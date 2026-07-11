import { and, eq, sql } from "drizzle-orm";
import { MAX_BET_NUMBERS_PER_BATCH } from "shared";
import { db } from "../../database/postgres";
import {
	bets,
	draws,
	ledgerEntries,
	wallets,
} from "../../database/schema/domain";
import {
	badRequest,
	conflict,
	insufficientFunds,
	notFound,
} from "../../lib/errors";
import { createId } from "../../lib/ids";
import { writeAuditLog } from "../audit/service";
import { closeExpiredOpenDraws, validateDrawNumber } from "../draw/service";
import {
	createRequestHash,
	findIdempotentResponse,
	saveIdempotentResponse,
} from "../idempotency/service";
import { publishPlayerResources } from "../player/events";
import { ensureWallet } from "../wallet/service";
import { formatAmount } from "./formatters";
import {
	getActiveBetLimit,
	validateMinimumBetAmount,
	validateNumberStakeLimit,
} from "./limits";
export { listBets } from "./queries";
import type { BetWriteResult, PlaceBetInput, PlaceBetsInput, RequestMeta } from "./types";

export const placeBet = async (
	input: PlaceBetInput,
	meta: RequestMeta,
) => {
	await closeExpiredOpenDraws();

	const [draw] = await db
		.select()
		.from(draws)
		.where(eq(draws.id, input.drawId))
		.limit(1);

	if (!draw) {
		throw notFound("Draw not found");
	}

	if (draw.status !== "open" || draw.closeAt <= new Date()) {
		throw conflict("Betting is closed for this draw");
	}

	const normalizedNumber = validateDrawNumber(input.number, draw.gameType);
	const limit = await getActiveBetLimit(draw.gameType);
	const odds = input.odds ?? limit.defaultOdds;
	validateMinimumBetAmount(input.amount, limit);

	await ensureWallet(input.userId);
	const betId = input.idempotencyKey?.trim() || createId();

	if (input.idempotencyKey) {
		const [existingBet] = await db
			.select()
			.from(bets)
			.where(eq(bets.id, betId))
			.limit(1);

		if (existingBet) {
			if (
				existingBet.amount !== input.amount ||
				existingBet.drawId !== input.drawId ||
				existingBet.number !== normalizedNumber ||
				existingBet.userId !== input.userId
			) {
				throw conflict("Idempotency key was already used for a different bet");
			}

			const [wallet] = await db
				.select()
				.from(wallets)
				.where(eq(wallets.userId, input.userId))
				.limit(1);
			const [ledgerEntry] = await db
				.select()
				.from(ledgerEntries)
				.where(
					and(
						eq(ledgerEntries.userId, input.userId),
						eq(ledgerEntries.type, "bet_debit"),
						eq(ledgerEntries.referenceType, "bet"),
						eq(ledgerEntries.referenceId, existingBet.id),
					),
				)
				.limit(1);

			if (!wallet || !ledgerEntry) {
				throw conflict("Bet placement could not be recovered");
			}

			return {
				bet: existingBet,
				idempotent: true,
				ledgerEntry,
				wallet,
			};
		}
	}

	const result = await db.transaction(async (tx) => {
		await tx.execute(
			sql`select pg_advisory_xact_lock(hashtext(${input.drawId}), hashtext(${normalizedNumber}))`,
		);

		const [currentDraw] = await tx
			.select()
			.from(draws)
			.where(eq(draws.id, input.drawId))
			.limit(1);

		if (!currentDraw) {
			throw notFound("Draw not found");
		}

		if (currentDraw.status !== "open" || currentDraw.closeAt <= new Date()) {
			throw conflict("Betting is closed for this draw");
		}

		validateDrawNumber(normalizedNumber, currentDraw.gameType);

		await validateNumberStakeLimit(tx, {
			amount: input.amount,
			drawId: input.drawId,
			limit,
			number: normalizedNumber,
		});

		const [updatedWallet] = await tx
			.update(wallets)
			.set({
				balance: sql`${wallets.balance} - ${input.amount}`,
				updatedAt: new Date(),
			})
			.where(
				sql`${wallets.userId} = ${input.userId} and ${wallets.balance} >= ${input.amount}`,
			)
			.returning();

		if (!updatedWallet) {
			throw insufficientFunds();
		}

		const [bet] = await tx
			.insert(bets)
			.values({
				amount: input.amount,
				drawId: input.drawId,
				id: betId,
				number: normalizedNumber,
				odds,
				payout: 0,
				placedByUserId: meta.actorUserId,
				status: "pending",
				userId: input.userId,
			})
			.returning();

		const [ledgerEntry] = await tx
			.insert(ledgerEntries)
			.values({
				amount: -input.amount,
				balanceAfter: updatedWallet.balance,
				createdByUserId: meta.actorUserId,
				id: createId(),
				referenceId: betId,
				referenceType: "bet",
				type: "bet_debit",
				userId: input.userId,
			})
			.returning();

		await writeAuditLog({
			action: "bet.place",
			actorUserId: meta.actorUserId,
			entityId: betId,
			entityType: "bet",
			ipAddress: meta.ipAddress,
			metadata: {
				amount: input.amount,
				drawId: input.drawId,
				number: normalizedNumber,
				odds,
				userId: input.userId,
			},
			userAgent: meta.userAgent,
		}, tx);

		return {
			bet,
			idempotent: false,
			ledgerEntry,
			wallet: updatedWallet,
		};
	});

	publishPlayerResources(["bets", "ledger", "me"], { userId: input.userId });

	return result;
};

export const placeBets = async (
	input: PlaceBetsInput,
	meta: RequestMeta,
) => {
	await closeExpiredOpenDraws();

	const [draw] = await db
		.select()
		.from(draws)
		.where(eq(draws.id, input.drawId))
		.limit(1);

	if (!draw) {
		throw notFound("Draw not found");
	}

	if (draw.status !== "open" || draw.closeAt <= new Date()) {
		throw conflict("Betting is closed for this draw");
	}

	const numbers = [
		...new Set(input.numbers.map((number) => validateDrawNumber(number, draw.gameType))),
	].sort();

	if (numbers.length === 0) {
		throw badRequest("Select at least one number");
	}

	if (numbers.length > MAX_BET_NUMBERS_PER_BATCH) {
		throw badRequest(
			`A bet slip can contain up to ${MAX_BET_NUMBERS_PER_BATCH} numbers`,
		);
	}

	const limit = await getActiveBetLimit(draw.gameType);
	const odds = input.odds ?? limit.defaultOdds;
	validateMinimumBetAmount(input.amount, limit);

	const totalStake = input.amount * numbers.length;
	const idempotencyScope = "player.bets.batch";
	const requestHash = await createRequestHash({
		amount: input.amount,
		drawId: input.drawId,
		numbers,
		odds,
		userId: input.userId,
	});

	const result = await db.transaction(async (tx) => {
		const idempotentResponse = await findIdempotentResponse<{
			entries: BetWriteResult[];
			idempotent?: boolean;
			wallet: typeof wallets.$inferSelect;
		}>(tx, {
			key: input.idempotencyKey,
			requestHash,
			scope: idempotencyScope,
			userId: input.userId,
		});

		if (idempotentResponse) {
			return {
				...idempotentResponse,
				idempotent: true,
			};
		}

		await tx
			.insert(wallets)
			.values({
				userId: input.userId,
			})
			.onConflictDoNothing();

		for (const number of numbers) {
			await tx.execute(
				sql`select pg_advisory_xact_lock(hashtext(${input.drawId}), hashtext(${number}))`,
			);
		}

		const [currentDraw] = await tx
			.select()
			.from(draws)
			.where(eq(draws.id, input.drawId))
			.limit(1);

		if (!currentDraw) {
			throw notFound("Draw not found");
		}

		if (currentDraw.status !== "open" || currentDraw.closeAt <= new Date()) {
			throw conflict("Betting is closed for this draw");
		}

		for (const number of numbers) {
			validateDrawNumber(number, currentDraw.gameType);
		}

		for (const number of numbers) {
			await validateNumberStakeLimit(tx, {
				amount: input.amount,
				drawId: input.drawId,
				includeNumberInMessage: true,
				limit,
				number,
			});
		}

		const [walletBeforeDebit] = await tx
			.select()
			.from(wallets)
			.where(eq(wallets.userId, input.userId))
			.limit(1);

		if (!walletBeforeDebit || walletBeforeDebit.balance < totalStake) {
			throw insufficientFunds(
				`Wallet balance is insufficient. Balance ${formatAmount(
					walletBeforeDebit?.balance ?? 0,
				)}, needed ${formatAmount(totalStake)}.`,
				{
					balance: walletBeforeDebit?.balance ?? 0,
					needed: totalStake,
					shortfall: totalStake - (walletBeforeDebit?.balance ?? 0),
				},
			);
		}

		const [updatedWallet] = await tx
			.update(wallets)
			.set({
				balance: sql`${wallets.balance} - ${totalStake}`,
				updatedAt: new Date(),
			})
			.where(
				sql`${wallets.userId} = ${input.userId} and ${wallets.balance} >= ${totalStake}`,
			)
			.returning();

		if (!updatedWallet) {
			throw insufficientFunds("Wallet balance changed before the bet was placed. Please try again.", {
				needed: totalStake,
			});
		}

		const betRows = numbers.map((number) => ({
			amount: input.amount,
			drawId: input.drawId,
			id: createId(),
			number,
			odds,
			payout: 0,
			placedByUserId: meta.actorUserId,
			status: "pending" as const,
			userId: input.userId,
		}));
		const insertedBets = await tx.insert(bets).values(betRows).returning();
		const balanceBeforeDebit = updatedWallet.balance + totalStake;
		const ledgerRows = insertedBets.map((bet, index) => ({
			amount: -input.amount,
			balanceAfter: balanceBeforeDebit - input.amount * (index + 1),
			createdByUserId: meta.actorUserId,
			id: createId(),
			referenceId: bet.id,
			referenceType: "bet" as const,
			type: "bet_debit" as const,
			userId: input.userId,
		}));
		const insertedLedgerEntries = await tx
			.insert(ledgerEntries)
			.values(ledgerRows)
			.returning();

		for (const bet of insertedBets) {
			await writeAuditLog({
				action: "bet.place",
				actorUserId: meta.actorUserId,
				entityId: bet.id,
				entityType: "bet",
				ipAddress: meta.ipAddress,
				metadata: {
					amount: input.amount,
					drawId: input.drawId,
					number: bet.number,
					odds,
					userId: input.userId,
				},
				userAgent: meta.userAgent,
			}, tx);
		}

		const ledgerByReferenceId = new Map(
			insertedLedgerEntries.map((entry) => [entry.referenceId, entry]),
		);

		const responseBody = {
			entries: insertedBets.map((bet) => ({
				bet,
				ledgerEntry: ledgerByReferenceId.get(bet.id) ?? insertedLedgerEntries[0],
				wallet: updatedWallet,
			})) as BetWriteResult[],
			idempotent: false,
			wallet: updatedWallet,
		};

		await saveIdempotentResponse(tx, {
			key: input.idempotencyKey,
			requestHash,
			responseBody,
			scope: idempotencyScope,
			userId: input.userId,
		});

		return responseBody;
	});

	if (!result.idempotent) {
		publishPlayerResources(["bets", "ledger", "me"], { userId: input.userId });
	}

	return result;
};

export const cancelBet = async (betId: string, meta: RequestMeta) => {
	await closeExpiredOpenDraws();

	const result = await db.transaction(async (tx) => {
		const [existingBet] = await tx
			.select()
			.from(bets)
			.where(eq(bets.id, betId))
			.limit(1);

		if (!existingBet) {
			throw notFound("Bet not found");
		}

		if (existingBet.status !== "pending") {
			throw conflict("Only pending bets can be cancelled");
		}

		const [draw] = await tx
			.select()
			.from(draws)
			.where(eq(draws.id, existingBet.drawId))
			.limit(1);

		if (!draw || draw.closeAt <= new Date() || draw.status !== "open") {
			throw conflict("Bet cannot be cancelled after draw close");
		}

		const [updatedBet] = await tx
			.update(bets)
			.set({
				cancelledAt: new Date(),
				cancelledByUserId: meta.actorUserId,
				status: "cancelled",
				updatedAt: new Date(),
			})
			.where(and(eq(bets.id, betId), eq(bets.status, "pending")))
			.returning();

		if (!updatedBet) {
			throw conflict("Only pending bets can be cancelled");
		}

		const [updatedWallet] = await tx
			.update(wallets)
			.set({
				balance: sql`${wallets.balance} + ${existingBet.amount}`,
				updatedAt: new Date(),
			})
			.where(eq(wallets.userId, existingBet.userId))
			.returning();

		if (!updatedWallet) {
			throw notFound("Wallet not found");
		}

		const [ledgerEntry] = await tx
			.insert(ledgerEntries)
			.values({
				amount: existingBet.amount,
				balanceAfter: updatedWallet.balance,
				createdByUserId: meta.actorUserId,
				id: createId(),
				referenceId: betId,
				referenceType: "bet",
				type: "bet_refund",
				userId: existingBet.userId,
			})
			.returning();

		await writeAuditLog({
			action: "bet.cancel",
			actorUserId: meta.actorUserId,
			entityId: betId,
			entityType: "bet",
			ipAddress: meta.ipAddress,
			metadata: { amount: existingBet.amount },
			userAgent: meta.userAgent,
		}, tx);

		return {
			bet: updatedBet,
			ledgerEntry,
			wallet: updatedWallet,
		};
	});

	publishPlayerResources(["bets", "ledger", "me"], {
		userId: result.bet?.userId ?? "",
	});

	return result;
};
