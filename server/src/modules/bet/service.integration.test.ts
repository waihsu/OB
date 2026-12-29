import { and, eq } from "drizzle-orm";
import { describe, expect } from "bun:test";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";
import { createId } from "../../lib/ids";

const createOpenDraw = async (gameType: "two_d" | "three_d" = "two_d") => {
	const { db, domainSchema } = await loadIntegrationDb();
	const drawId = createId();
	const now = new Date();

	await db.insert(domainSchema.draws).values({
		closeAt: new Date(now.getTime() + 60_000),
		id: drawId,
		gameType,
		name: "Integration draw",
		openAt: now,
		status: "open",
	});

	return drawId;
};

const fundWallet = async (
	adminUserId: string,
	playerUserId: string,
	amount = 10_000,
) => {
	const { adjustWallet } = await import("../wallet/service");

	return adjustWallet({
		actorUserId: adminUserId,
		amount,
		type: "credit",
		userId: playerUserId,
	});
};

const expectRejectsWithMessage = async (
	action: Promise<unknown>,
	message: string,
) => {
	let caughtError: unknown;

	try {
		await action;
	} catch (error) {
		caughtError = error;
	}

	expect(caughtError).toBeInstanceOf(Error);
	expect((caughtError as Error).message).toContain(message);
};

describe("bet service integration", () => {
	integrationTest("places bets with wallet debit, ledger, and audit rows", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-place");
		await createTestUser("player-bet-place");
		await fundWallet("admin-bet-place", "player-bet-place");

		const result = await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "42",
				userId: "player-bet-place",
			},
			{ actorUserId: "admin-bet-place" },
		);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-place"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.referenceId, result.bet?.id ?? ""));
		const betAuditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "bet.place"));

		expect(result.bet?.status).toBe("pending");
		expect(result.bet?.odds).toBe(80);
		expect(result.wallet?.balance).toBe(9_000);
		expect(wallet?.balance).toBe(9_000);
		expect(ledgerRows).toHaveLength(1);
		expect(ledgerRows[0]?.type).toBe("bet_debit");
		expect(ledgerRows[0]?.amount).toBe(-1_000);
		expect(betAuditRows).toHaveLength(1);
	});

	integrationTest("uses the 3D payout multiplier for new 3D bets", async () => {
		const { placeBet } = await import("./service");
		const drawId = await createOpenDraw("three_d");

		await createTestUser("admin-three-d-odds");
		await createTestUser("player-three-d-odds");
		await fundWallet("admin-three-d-odds", "player-three-d-odds");

		const result = await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "123",
				userId: "player-three-d-odds",
			},
			{ actorUserId: "admin-three-d-odds" },
		);

		expect(result.bet?.odds).toBe(500);
	});

	integrationTest("uses the 3D payout multiplier for batch 3D bets", async () => {
		const { placeBets } = await import("./service");
		const drawId = await createOpenDraw("three_d");

		await createTestUser("admin-three-d-batch-odds");
		await createTestUser("player-three-d-batch-odds");
		await fundWallet(
			"admin-three-d-batch-odds",
			"player-three-d-batch-odds",
		);

		const result = await placeBets(
			{
				amount: 1_000,
				drawId,
				numbers: ["123", "456"],
				userId: "player-three-d-batch-odds",
			},
			{ actorUserId: "admin-three-d-batch-odds" },
		);

		expect(result.entries.map((entry) => entry.bet.odds)).toEqual([500, 500]);
	});

	integrationTest("cancels pending bets with wallet refund and ledger row", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { cancelBet, placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-cancel");
		await createTestUser("player-bet-cancel");
		await fundWallet("admin-bet-cancel", "player-bet-cancel");

		const placed = await placeBet(
			{
				amount: 2_500,
				drawId,
				number: "24",
				userId: "player-bet-cancel",
			},
			{ actorUserId: "admin-bet-cancel" },
		);
		const cancelled = await cancelBet(placed.bet?.id ?? "", {
			actorUserId: "admin-bet-cancel",
		});
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-cancel"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.referenceId, placed.bet?.id ?? ""));
		const betAuditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.entityId, placed.bet?.id ?? ""));

		expect(cancelled.bet?.status).toBe("cancelled");
		expect(cancelled.wallet?.balance).toBe(10_000);
		expect(wallet?.balance).toBe(10_000);
		expect(ledgerRows.map((row) => row.type).sort()).toEqual([
			"bet_debit",
			"bet_refund",
		]);
		expect(betAuditRows.map((row) => row.action).sort()).toEqual([
			"bet.cancel",
			"bet.place",
		]);
	});

	integrationTest("applies the configured cancellation fee and persists the net refund", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { cancelBet, placeBet } = await import("./service");
		const { cancelPlayerBet } = await import("../player/commands");
		const { updateWalletTransactionLimits } = await import("../wallet-request/limits");
		const drawId = await createOpenDraw();
		await createTestUser("admin-bet-cancel-fee");
		await createTestUser("player-bet-cancel-fee");
		await fundWallet("admin-bet-cancel-fee", "player-bet-cancel-fee", 5_000);
		await updateWalletTransactionLimits({
			betCancelFeePercent: 10,
			depositDailyMax: 5_000_000,
			depositMax: 1_000_000,
			depositMin: 1_000,
			withdrawalDailyMax: 5_000_000,
			withdrawalMax: 1_000_000,
			withdrawalMin: 1_000,
		}, { actorUserId: "admin-bet-cancel-fee" });
		const placed = await placeBet(
			{ amount: 1_000, drawId, number: "24", userId: "player-bet-cancel-fee" },
			{ actorUserId: "player-bet-cancel-fee" },
		);
		const cancelled = await cancelPlayerBet(placed.bet?.id ?? "", {
			ipAddress: null,
			userAgent: null,
			userId: "player-bet-cancel-fee",
		});
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-cancel-fee"))
			.limit(1);
		const [refund] = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(
				and(
					eq(domainSchema.ledgerEntries.referenceId, placed.bet?.id ?? ""),
					eq(domainSchema.ledgerEntries.type, "bet_refund"),
				),
			);

		expect(cancelled.cancellationFeePercent).toBe(10);
		expect(cancelled.cancellationFee).toBe(100);
		expect(cancelled.refundAmount).toBe(900);
		expect(cancelled.bet?.payout).toBe(900);
		expect(wallet?.balance).toBe(4_900);
		expect(refund?.amount).toBe(900);

		const operatorCancelledBet = await placeBet(
			{ amount: 1_000, drawId, number: "25", userId: "player-bet-cancel-fee" },
			{ actorUserId: "player-bet-cancel-fee" },
		);
		const operatorCancellation = await cancelBet(
			operatorCancelledBet.bet?.id ?? "",
			{ actorUserId: "admin-bet-cancel-fee" },
		);
		expect(operatorCancellation.cancellationFee).toBe(0);
		expect(operatorCancellation.refundAmount).toBe(1_000);
	});

	integrationTest("prevents double cancellation from refunding twice", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { cancelBet, placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-double-cancel");
		await createTestUser("player-bet-double-cancel");
		await fundWallet("admin-bet-double-cancel", "player-bet-double-cancel");

		const placed = await placeBet(
			{
				amount: 2_000,
				drawId,
				number: "26",
				userId: "player-bet-double-cancel",
			},
			{ actorUserId: "admin-bet-double-cancel" },
		);

		await cancelBet(placed.bet?.id ?? "", {
			actorUserId: "admin-bet-double-cancel",
		});
		await expectRejectsWithMessage(
			cancelBet(placed.bet?.id ?? "", {
				actorUserId: "admin-bet-double-cancel",
			}),
			"Only pending bets can be cancelled",
		);

		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-double-cancel"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.referenceId, placed.bet?.id ?? ""));

		expect(wallet?.balance).toBe(10_000);
		expect(ledgerRows.map((row) => row.type).sort()).toEqual([
			"bet_debit",
			"bet_refund",
		]);
	});

	integrationTest("rejects bet placement when wallet balance is insufficient", async () => {
		const { placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet");
		await createTestUser("player-bet");

		await expectRejectsWithMessage(
			placeBet(
				{
					amount: 1_000,
					drawId,
					number: "42",
					userId: "player-bet",
				},
				{ actorUserId: "admin-bet" },
			),
			"Wallet balance is insufficient",
		);
	});

	integrationTest("places multiple player bets with one wallet debit", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBets } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-batch");
		await createTestUser("player-bet-batch");
		await fundWallet("admin-bet-batch", "player-bet-batch", 5_000);

		const result = await placeBets(
			{
				amount: 1_000,
				drawId,
				numbers: ["01", "02", "03"],
				userId: "player-bet-batch",
			},
			{ actorUserId: "player-bet-batch" },
		);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-batch"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.userId, "player-bet-batch"));
		const betRows = await db
			.select()
			.from(domainSchema.bets)
			.where(eq(domainSchema.bets.userId, "player-bet-batch"));

		expect(result.entries).toHaveLength(3);
		expect(result.wallet.balance).toBe(2_000);
		expect(wallet?.balance).toBe(2_000);
		expect(betRows.map((row) => row.number).sort()).toEqual(["01", "02", "03"]);
		expect(ledgerRows.filter((row) => row.type === "bet_debit")).toHaveLength(3);
		expect(result.entries.map((entry) => entry.ledgerEntry.balanceAfter)).toEqual([
			4_000,
			3_000,
			2_000,
		]);
		expect(
			ledgerRows
				.filter((row) => row.type === "bet_debit")
				.map((row) => row.balanceAfter)
				.sort((left, right) => right - left),
		).toEqual([4_000, 3_000, 2_000]);
	});

	integrationTest("keeps repeated single bet placement idempotent with the same key", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-place-idempotent");
		await createTestUser("player-bet-place-idempotent");
		await fundWallet(
			"admin-bet-place-idempotent",
			"player-bet-place-idempotent",
			5_000,
		);

		const first = await placeBet(
			{
				amount: 1_000,
				drawId,
				idempotencyKey: "single-bet-idempotency-test",
				number: "12",
				userId: "player-bet-place-idempotent",
			},
			{ actorUserId: "admin-bet-place-idempotent" },
		);
		const second = await placeBet(
			{
				amount: 1_000,
				drawId,
				idempotencyKey: "single-bet-idempotency-test",
				number: "12",
				userId: "player-bet-place-idempotent",
			},
			{ actorUserId: "admin-bet-place-idempotent" },
		);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-place-idempotent"))
			.limit(1);
		const betRows = await db
			.select()
			.from(domainSchema.bets)
			.where(eq(domainSchema.bets.userId, "player-bet-place-idempotent"));
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.userId, "player-bet-place-idempotent"));

		expect(first.idempotent).toBe(false);
		expect(second.idempotent).toBe(true);
		expect(first.bet?.id).toBe(second.bet?.id);
		expect(wallet?.balance).toBe(4_000);
		expect(betRows).toHaveLength(1);
		expect(ledgerRows.filter((row) => row.type === "bet_debit")).toHaveLength(1);
	});

	integrationTest("serializes concurrent single bet retries with the same idempotency key", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("./service");
		const drawId = await createOpenDraw();
		await createTestUser("admin-bet-place-concurrent-key");
		await createTestUser("player-bet-place-concurrent-key");
		await fundWallet(
			"admin-bet-place-concurrent-key",
			"player-bet-place-concurrent-key",
			5_000,
		);

		const input = {
			amount: 1_000,
			drawId,
			idempotencyKey: "single-bet-concurrent-key",
			number: "12",
			userId: "player-bet-place-concurrent-key",
		};
		const [first, second] = await Promise.all([
			placeBet(input, { actorUserId: "admin-bet-place-concurrent-key" }),
			placeBet(input, { actorUserId: "admin-bet-place-concurrent-key" }),
		]);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, input.userId))
			.limit(1);
		const rows = await db
			.select()
			.from(domainSchema.bets)
			.where(eq(domainSchema.bets.userId, input.userId));
		const debits = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.userId, input.userId));

		expect([first.idempotent, second.idempotent].sort()).toEqual([false, true]);
		expect(first.bet?.id).toBe(second.bet?.id);
		expect(wallet?.balance).toBe(4_000);
		expect(rows).toHaveLength(1);
		expect(debits.filter((row) => row.type === "bet_debit")).toHaveLength(1);
	});

	integrationTest("rejects batch bets before creating partial rows when balance is insufficient", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBets } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-batch-insufficient");
		await createTestUser("player-bet-batch-insufficient");
		await fundWallet(
			"admin-bet-batch-insufficient",
			"player-bet-batch-insufficient",
			1_000,
		);

		await expectRejectsWithMessage(
			placeBets(
				{
					amount: 1_000,
					drawId,
					numbers: ["01", "02"],
					userId: "player-bet-batch-insufficient",
				},
				{ actorUserId: "player-bet-batch-insufficient" },
			),
			"Balance 1,000, needed 2,000",
		);

		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-bet-batch-insufficient"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.userId, "player-bet-batch-insufficient"));
		const betRows = await db
			.select()
			.from(domainSchema.bets)
			.where(eq(domainSchema.bets.userId, "player-bet-batch-insufficient"));

		expect(wallet?.balance).toBe(1_000);
		expect(betRows).toHaveLength(0);
		expect(ledgerRows.filter((row) => row.type === "bet_debit")).toHaveLength(0);
	});

	integrationTest("rejects bet placement after draw close", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("./service");
		const { adjustWallet } = await import("../wallet/service");
		const drawId = createId();
		const now = new Date();

		await createTestUser("admin-closed-draw");
		await createTestUser("player-closed-draw");
		await db.insert(domainSchema.draws).values({
			closeAt: new Date(now.getTime() - 1_000),
			id: drawId,
			name: "Closed draw",
			openAt: new Date(now.getTime() - 60_000),
			status: "open",
		});
		await adjustWallet({
			actorUserId: "admin-closed-draw",
			amount: 10_000,
			type: "credit",
			userId: "player-closed-draw",
		});

		await expectRejectsWithMessage(
			placeBet(
				{
					amount: 1_000,
					drawId,
					number: "24",
					userId: "player-closed-draw",
				},
				{ actorUserId: "admin-closed-draw" },
			),
			"Betting is closed for this draw",
		);
	});

	integrationTest("enforces active bet amount limits", async () => {
		const { placeBet } = await import("./service");
		const { upsertActiveBetLimit } = await import("../bet-limit/service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-limit-enforced");
		await createTestUser("player-bet-limit-enforced");
		await fundWallet(
			"admin-bet-limit-enforced",
			"player-bet-limit-enforced",
			20_000,
		);
		await upsertActiveBetLimit(
			"two_d",
			{
				defaultOdds: 90,
				maxBet: 2_000,
				minBet: 500,
				perNumberCap: 10_000,
			},
			{ actorUserId: "admin-bet-limit-enforced" },
		);

		await expectRejectsWithMessage(
			placeBet(
				{
					amount: 499,
					drawId,
					number: "10",
					userId: "player-bet-limit-enforced",
				},
				{ actorUserId: "admin-bet-limit-enforced" },
			),
			"Bet amount must be between 500 and 2000",
		);

		await expectRejectsWithMessage(
			placeBet(
				{
					amount: 2_001,
					drawId,
					number: "10",
					userId: "player-bet-limit-enforced",
				},
				{ actorUserId: "admin-bet-limit-enforced" },
			),
			"Bet amount must be between 500 and 2000",
		);
	});

	integrationTest("enforces per-number cap for pending bets", async () => {
		const { placeBet } = await import("./service");
		const { upsertActiveBetLimit } = await import("../bet-limit/service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-cap");
		await createTestUser("player-bet-cap-a");
		await createTestUser("player-bet-cap-b");
		await fundWallet("admin-bet-cap", "player-bet-cap-a", 20_000);
		await fundWallet("admin-bet-cap", "player-bet-cap-b", 20_000);
		await upsertActiveBetLimit(
			"two_d",
			{
				defaultOdds: 80,
				maxBet: 10_000,
				minBet: 100,
				perNumberCap: 1_500,
			},
			{ actorUserId: "admin-bet-cap" },
		);

		await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "55",
				userId: "player-bet-cap-a",
			},
			{ actorUserId: "admin-bet-cap" },
		);

		await expectRejectsWithMessage(
			placeBet(
				{
					amount: 600,
					drawId,
					number: "55",
					userId: "player-bet-cap-b",
				},
				{ actorUserId: "admin-bet-cap" },
			),
			"Per-number cap exceeded",
		);
	});

	integrationTest("serializes concurrent bets against the per-number cap", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("./service");
		const { upsertActiveBetLimit } = await import("../bet-limit/service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-cap-concurrent");
		await createTestUser("player-bet-cap-concurrent-a");
		await createTestUser("player-bet-cap-concurrent-b");
		await fundWallet(
			"admin-bet-cap-concurrent",
			"player-bet-cap-concurrent-a",
			20_000,
		);
		await fundWallet(
			"admin-bet-cap-concurrent",
			"player-bet-cap-concurrent-b",
			20_000,
		);
		await upsertActiveBetLimit(
			"two_d",
			{
				defaultOdds: 80,
				maxBet: 10_000,
				minBet: 100,
				perNumberCap: 1_000,
			},
			{ actorUserId: "admin-bet-cap-concurrent" },
		);

		const results = await Promise.allSettled([
			placeBet(
				{
					amount: 800,
					drawId,
					number: "66",
					userId: "player-bet-cap-concurrent-a",
				},
				{ actorUserId: "admin-bet-cap-concurrent" },
			),
			placeBet(
				{
					amount: 800,
					drawId,
					number: "66",
					userId: "player-bet-cap-concurrent-b",
				},
				{ actorUserId: "admin-bet-cap-concurrent" },
			),
		]);
		const bets = await db
			.select()
			.from(domainSchema.bets)
			.where(eq(domainSchema.bets.drawId, drawId));

		expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
		expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
		expect(bets).toHaveLength(1);
	});

	integrationTest("rejects cancellation after draw close", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { cancelBet, placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-cancel-closed");
		await createTestUser("player-bet-cancel-closed");
		await fundWallet("admin-bet-cancel-closed", "player-bet-cancel-closed");

		const placed = await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "77",
				userId: "player-bet-cancel-closed",
			},
			{ actorUserId: "admin-bet-cancel-closed" },
		);
		await db
			.update(domainSchema.draws)
			.set({ closeAt: new Date(Date.now() - 1_000) })
			.where(eq(domainSchema.draws.id, drawId));

		await expectRejectsWithMessage(
			cancelBet(placed.bet?.id ?? "", {
				actorUserId: "admin-bet-cancel-closed",
			}),
			"Bet cannot be cancelled after draw close",
		);
	});

	integrationTest("rejects cancellation for non-pending bets", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { cancelBet, placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-cancel-status");
		await createTestUser("player-bet-cancel-status");
		await fundWallet("admin-bet-cancel-status", "player-bet-cancel-status");

		const placed = await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "88",
				userId: "player-bet-cancel-status",
			},
			{ actorUserId: "admin-bet-cancel-status" },
		);
		await db
			.update(domainSchema.bets)
			.set({ status: "won" })
			.where(eq(domainSchema.bets.id, placed.bet?.id ?? ""));

		await expectRejectsWithMessage(
			cancelBet(placed.bet?.id ?? "", {
				actorUserId: "admin-bet-cancel-status",
			}),
			"Only pending bets can be cancelled",
		);
	});

	integrationTest("prevents players from cancelling another player's bet", async () => {
		const { cancelPlayerBet } = await import("../player/service");
		const { placeBet } = await import("./service");
		const drawId = await createOpenDraw();

		await createTestUser("admin-bet-owner");
		await createTestUser("player-bet-owner-a");
		await createTestUser("player-bet-owner-b");
		await fundWallet("admin-bet-owner", "player-bet-owner-a");

		const placed = await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "31",
				userId: "player-bet-owner-a",
			},
			{ actorUserId: "admin-bet-owner" },
		);

		await expectRejectsWithMessage(
			cancelPlayerBet(placed.bet?.id ?? "", {
				userId: "player-bet-owner-b",
			}),
			"Bet not found",
		);
	});
});
