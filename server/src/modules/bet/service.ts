import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import {
	betLimits,
	betNumberLimits,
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
import { closeExpiredOpenDraws } from "../draw/service";
import {
	createRequestHash,
	findIdempotentResponse,
	saveIdempotentResponse,
} from "../idempotency/service";
import { publishPlayerResources } from "../player/events";
import { ensureWallet } from "../wallet/service";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

type BetWriteResult = {
	bet: typeof bets.$inferSelect;
	ledgerEntry: typeof ledgerEntries.$inferSelect;
	wallet: typeof wallets.$inferSelect;
};

const formatAmount = (value: number) => new Intl.NumberFormat("en-US").format(value);

const getActiveBetLimit = async () => {
	const [limit] = await db
		.select()
		.from(betLimits)
		.where(eq(betLimits.isActive, true))
		.limit(1);

	return (
		limit ?? {
			defaultOdds: 80,
			maxBet: 100_000,
			minBet: 100,
			perNumberCap: 1_000_000,
		}
	);
};

export const placeBet = async (
	input: {
		amount: number;
		drawId: string;
		idempotencyKey?: string;
		number: string;
		odds?: number;
		userId: string;
	},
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

	const limit = await getActiveBetLimit();
	const odds = input.odds ?? limit.defaultOdds;

	if (input.amount < limit.minBet) {
		throw badRequest(`Bet amount must be at least ${limit.minBet}`);
	}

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
				existingBet.number !== input.number ||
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
			sql`select pg_advisory_xact_lock(hashtext(${input.drawId}), hashtext(${input.number}))`,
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

		const [numberTotal] = await tx
			.select({
				total: sql<number>`coalesce(sum(${bets.amount}), 0)`,
			})
			.from(bets)
			.where(
				and(
					eq(bets.drawId, input.drawId),
					eq(bets.number, input.number),
					eq(bets.status, "pending"),
				),
			);

		// Check per-number overrides (one-time max and per-number cap)
		const [numberLimit] = await tx
			.select()
			.from(betNumberLimits)
			.where(and(eq(betNumberLimits.number, input.number), eq(betNumberLimits.isActive, true)))
			.orderBy(desc(betNumberLimits.updatedAt))
			.limit(1);

		const effectiveMaxBet = numberLimit?.maxBet ?? limit.maxBet;
		const effectivePerNumberCap = numberLimit?.perNumberCap ?? limit.perNumberCap;

		if (input.amount > effectiveMaxBet) {
			throw badRequest(`Bet amount must be between ${limit.minBet} and ${effectiveMaxBet}`);
		}

		if ((Number(numberTotal?.total ?? 0) + input.amount) > effectivePerNumberCap) {
			throw conflict("Per-number cap exceeded");
		}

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
				number: input.number,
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
				number: input.number,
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
	input: {
		amount: number;
		drawId: string;
		idempotencyKey?: string;
		numbers: string[];
		odds?: number;
		userId: string;
	},
	meta: RequestMeta,
) => {
	await closeExpiredOpenDraws();

	const numbers = [...new Set(input.numbers)].sort();

	if (numbers.length === 0) {
		throw badRequest("Select at least one number");
	}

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

	const limit = await getActiveBetLimit();
	const odds = input.odds ?? limit.defaultOdds;

	if (input.amount < limit.minBet) {
		throw badRequest(`Bet amount must be at least ${limit.minBet}`);
	}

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
			const [numberTotal] = await tx
				.select({
					total: sql<number>`coalesce(sum(${bets.amount}), 0)`,
				})
				.from(bets)
				.where(
					and(
						eq(bets.drawId, input.drawId),
						eq(bets.number, number),
						eq(bets.status, "pending"),
					),
				);

			const [numberLimit] = await tx
				.select()
				.from(betNumberLimits)
				.where(and(eq(betNumberLimits.number, number), eq(betNumberLimits.isActive, true)))
				.orderBy(desc(betNumberLimits.updatedAt))
				.limit(1);

			const effectivePerNumberCap = numberLimit?.perNumberCap ?? limit.perNumberCap;
			const effectiveMaxBet = numberLimit?.maxBet ?? limit.maxBet;

			if (input.amount > effectiveMaxBet) {
				throw badRequest(`Bet amount must be between ${limit.minBet} and ${effectiveMaxBet} for ${number}`);
			}

			if ((Number(numberTotal?.total ?? 0) + input.amount) > effectivePerNumberCap) {
				throw conflict(`Per-number cap exceeded for ${number}`);
			}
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
		const ledgerRows = insertedBets.map((bet) => ({
			amount: -input.amount,
			balanceAfter: updatedWallet.balance,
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

export const listBets = async (filters: {
	drawId?: string;
	status?: "pending" | "cancelled" | "won" | "lost";
	userId?: string;
	limit?: number;
	number?: string;
	offset?: number;
}) => {
	const conditions = [
		filters.drawId ? eq(bets.drawId, filters.drawId) : undefined,
		filters.number ? eq(bets.number, filters.number) : undefined,
		filters.userId ? eq(bets.userId, filters.userId) : undefined,
		filters.status ? eq(bets.status, filters.status) : undefined,
	].filter(Boolean);

	return db
		.select()
		.from(bets)
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(bets.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};
