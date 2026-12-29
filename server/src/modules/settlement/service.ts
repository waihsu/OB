import { and, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { bets, draws, ledgerEntries, wallets } from "../../database/schema/domain";
import { conflict, notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { writeAuditLog } from "../audit/service";
import { sendPlayerPushNotification } from "../push/service";
import { publishPlayerResources } from "../player/events";

type RequestMeta = {
	actorUserId: string | null;
	ipAddress?: string | null;
	userAgent?: string | null;
};

export type SettlementPreview = {
	drawId: string;
	losingBets: number;
	result: string;
	totalBets: number;
	totalPayout: number;
	winningBets: number;
};

export const previewDrawSettlement = async (
	drawId: string,
): Promise<SettlementPreview> => {
	const [draw] = await db
		.select({ id: draws.id, result: draws.result, status: draws.status })
		.from(draws)
		.where(eq(draws.id, drawId))
		.limit(1);

	if (!draw) throw notFound("Draw not found");
	if (draw.status !== "resulted" || !draw.result) {
		throw conflict("Draw must have a confirmed result before settlement preview");
	}

	const pendingBets = await db
		.select({ amount: bets.amount, number: bets.number, odds: bets.odds })
		.from(bets)
		.where(and(eq(bets.drawId, drawId), eq(bets.status, "pending")));
	const winningBets = pendingBets.filter((bet) => bet.number === draw.result);

	return {
		drawId,
		losingBets: pendingBets.length - winningBets.length,
		result: draw.result,
		totalBets: pendingBets.length,
		totalPayout: winningBets.reduce((total, bet) => total + bet.amount * bet.odds, 0),
		winningBets: winningBets.length,
	};
};

export const settleDraw = async (drawId: string, meta: RequestMeta) => {
	const result = await db.transaction(async (tx) => {
		const winningUserIds: string[] = [];
		const losingUserIds: string[] = [];
		const [draw] = await tx
			.update(draws)
			.set({
				settledAt: new Date(),
				status: "settled",
				updatedAt: new Date(),
			})
			.where(
				sql`${draws.id} = ${drawId} and ${draws.status} = 'resulted' and ${draws.result} is not null`,
			)
			.returning();

		if (!draw) {
			const [existingDraw] = await tx
				.select()
				.from(draws)
				.where(eq(draws.id, drawId))
				.limit(1);

			if (!existingDraw) {
				throw notFound("Draw not found");
			}

			if (existingDraw.status === "settled") {
				return {
					idempotent: true,
					losingBets: 0,
					totalPayout: 0,
					winningBets: 0,
				};
			}

			throw conflict("Draw must have a result before settlement");
		}

		const pendingBets = await tx
			.select()
			.from(bets)
			.where(eq(bets.drawId, drawId));
		let winningBets = 0;
		let losingBets = 0;
		let totalPayout = 0;

		for (const bet of pendingBets) {
			if (bet.status !== "pending") {
				continue;
			}

			if (bet.number === draw.result) {
				const payout = bet.amount * bet.odds;
				const [updatedWallet] = await tx
					.update(wallets)
					.set({
						balance: sql`${wallets.balance} + ${payout}`,
						updatedAt: new Date(),
					})
					.where(eq(wallets.userId, bet.userId))
					.returning();

				if (!updatedWallet) {
					throw notFound("Wallet not found");
				}

				await tx.insert(ledgerEntries).values({
					amount: payout,
					balanceAfter: updatedWallet.balance,
					createdByUserId: meta.actorUserId ?? null,
					id: createId(),
					referenceId: bet.id,
					referenceType: "bet",
					type: "settlement_credit",
					userId: bet.userId,
				});

				await tx
					.update(bets)
					.set({
						payout,
						status: "won",
						updatedAt: new Date(),
					})
					.where(and(eq(bets.id, bet.id), eq(bets.status, "pending")));

				totalPayout += payout;
				winningBets += 1;
				winningUserIds.push(bet.userId);
			} else {
				await tx
					.update(bets)
					.set({
						payout: 0,
						status: "lost",
						updatedAt: new Date(),
					})
					.where(and(eq(bets.id, bet.id), eq(bets.status, "pending")));

				losingBets += 1;
				losingUserIds.push(bet.userId);
			}
		}

		await writeAuditLog({
			action: "draw.settle",
			actorUserId: meta.actorUserId ?? null,
			entityId: drawId,
			entityType: "draw",
			ipAddress: meta.ipAddress,
			metadata: {
				losingBets,
				result: draw.result,
				totalPayout,
				winningBets,
			},
			userAgent: meta.userAgent,
		}, tx);

		return {
			idempotent: false,
			losingBets,
			totalPayout,
			winningBets,
			winningUserIds,
			losingUserIds,
		};
	});

	publishPlayerResources(["draws", "bets", "ledger", "me"]);
	if (!result.idempotent) {
		for (const userId of new Set(result.winningUserIds)) void sendPlayerPushNotification({ body: "Your winning payout has been added to your wallet.", destination: "tickets", title: "Winning payout received", userId });
		for (const userId of new Set(result.losingUserIds)) void sendPlayerPushNotification({ body: "Your ticket has been settled. Open Tickets for details.", destination: "tickets", title: "Ticket settled", userId });
	}

	return result;
};
