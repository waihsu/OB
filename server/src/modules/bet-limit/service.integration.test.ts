import { describe, expect } from "bun:test";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";

describe("bet limit service integration", () => {
	integrationTest("returns defaults and persists active bet limits", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { getActiveBetLimitConfig, upsertActiveBetLimit } = await import("./service");

		await createTestUser("admin-bet-limit");

		const initial = await getActiveBetLimitConfig();

		expect(initial.id).toBeNull();
		expect(initial.minBet).toBe(100);
		expect(initial.maxBet).toBe(100_000);
		expect(initial.perNumberCap).toBe(1_000_000);
		expect(initial.defaultOdds).toBe(80);

		const saved = await upsertActiveBetLimit(
			{
				defaultOdds: 85,
				maxBet: 500_000,
				minBet: 200,
				perNumberCap: 2_500_000,
			},
			{
				actorUserId: "admin-bet-limit",
			},
		);
		if (!saved) {
			throw new Error("Expected saved bet limit");
		}

		const current = await getActiveBetLimitConfig();
		const auditRows = await db.select().from(domainSchema.auditLogs);

		expect(saved.id).toBeTruthy();
		expect(current.id).toBe(saved.id);
		expect(current.minBet).toBe(200);
		expect(current.maxBet).toBe(500_000);
		expect(current.perNumberCap).toBe(2_500_000);
		expect(current.defaultOdds).toBe(85);
		expect(auditRows).toHaveLength(1);
		expect(auditRows[0]?.action).toBe("bet.limit.update");
	});
});
