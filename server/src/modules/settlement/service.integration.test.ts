import { eq } from "drizzle-orm";
import { describe, expect } from "bun:test";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";
import { createId } from "../../lib/ids";

describe("settlement service integration", () => {
	integrationTest("pays winners once and keeps repeated settlement idempotent", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("../bet/service");
		const { settleDraw } = await import("./service");
		const { adjustWallet } = await import("../wallet/service");
		const drawId = createId();
		const now = new Date();

		await createTestUser("admin-settle");
		await createTestUser("winner-settle");
		await createTestUser("loser-settle");
		await db.insert(domainSchema.draws).values({
			closeAt: new Date(now.getTime() + 60_000),
			id: drawId,
			name: "Settlement draw",
			openAt: now,
			status: "open",
		});
		await adjustWallet({
			actorUserId: "admin-settle",
			amount: 10_000,
			type: "credit",
			userId: "winner-settle",
		});
		await adjustWallet({
			actorUserId: "admin-settle",
			amount: 10_000,
			type: "credit",
			userId: "loser-settle",
		});
		await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "42",
				odds: 80,
				userId: "winner-settle",
			},
			{ actorUserId: "admin-settle" },
		);
		await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "24",
				odds: 80,
				userId: "loser-settle",
			},
			{ actorUserId: "admin-settle" },
		);
		await db
			.update(domainSchema.draws)
			.set({
				result: "42",
				status: "resulted",
			})
			.where(eq(domainSchema.draws.id, drawId));

		const firstSettlement = await settleDraw(drawId, {
			actorUserId: "admin-settle",
		});
		const secondSettlement = await settleDraw(drawId, {
			actorUserId: "admin-settle",
		});
		const [winnerWallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "winner-settle"))
			.limit(1);
		const [loserWallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "loser-settle"))
			.limit(1);
		const settlementCredits = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.type, "settlement_credit"));
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "draw.settle"));

		expect(firstSettlement).toMatchObject({
			idempotent: false,
			losingBets: 1,
			totalPayout: 80_000,
			winningBets: 1,
		});
		expect(secondSettlement.idempotent).toBe(true);
		expect(winnerWallet?.balance).toBe(89_000);
		expect(loserWallet?.balance).toBe(9_000);
		expect(settlementCredits).toHaveLength(1);
		expect(auditRows).toHaveLength(1);
	});

	integrationTest("serializes concurrent settlement attempts", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { placeBet } = await import("../bet/service");
		const { settleDraw } = await import("./service");
		const { adjustWallet } = await import("../wallet/service");
		const drawId = createId();
		const now = new Date();

		await createTestUser("admin-settle-concurrent");
		await createTestUser("winner-settle-concurrent");
		await db.insert(domainSchema.draws).values({
			closeAt: new Date(now.getTime() + 60_000),
			id: drawId,
			name: "Concurrent settlement draw",
			openAt: now,
			status: "open",
		});
		await adjustWallet({
			actorUserId: "admin-settle-concurrent",
			amount: 10_000,
			type: "credit",
			userId: "winner-settle-concurrent",
		});
		await placeBet(
			{
				amount: 1_000,
				drawId,
				number: "42",
				odds: 80,
				userId: "winner-settle-concurrent",
			},
			{ actorUserId: "admin-settle-concurrent" },
		);
		await db
			.update(domainSchema.draws)
			.set({
				result: "42",
				status: "resulted",
			})
			.where(eq(domainSchema.draws.id, drawId));

		const results = await Promise.allSettled([
			settleDraw(drawId, { actorUserId: "admin-settle-concurrent" }),
			settleDraw(drawId, { actorUserId: "admin-settle-concurrent" }),
		]);
		const [winnerWallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "winner-settle-concurrent"))
			.limit(1);
		const settlementCredits = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.type, "settlement_credit"));
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "draw.settle"));

		expect(results.every((result) => result.status === "fulfilled")).toBe(true);
		expect(winnerWallet?.balance).toBe(89_000);
		expect(settlementCredits).toHaveLength(1);
		expect(auditRows).toHaveLength(1);
	});
});
