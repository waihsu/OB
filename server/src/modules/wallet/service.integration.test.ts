import { describe, expect } from "bun:test";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";

describe("wallet service integration", () => {
	integrationTest("credits and debits a wallet with immutable ledger entries", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { adjustWallet, listLedgerEntries } = await import("./service");

		await createTestUser("admin-wallet");
		await createTestUser("player-wallet");

		const credit = await adjustWallet({
			actorUserId: "admin-wallet",
			amount: 10_000,
			type: "credit",
			userId: "player-wallet",
		});
		const debit = await adjustWallet({
			actorUserId: "admin-wallet",
			amount: 2_500,
			type: "debit",
			userId: "player-wallet",
		});
		const ledger = await listLedgerEntries({ userId: "player-wallet" });
		const auditRows = await db.select().from(domainSchema.auditLogs);

		expect(credit.wallet.balance).toBe(10_000);
		expect(debit.wallet.balance).toBe(7_500);
		expect(ledger).toHaveLength(2);
		expect(auditRows).toHaveLength(2);
	});

	integrationTest("keeps repeated manual adjustments idempotent with the same key", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { adjustWallet, listLedgerEntries } = await import("./service");

		await createTestUser("admin-wallet-idempotent");
		await createTestUser("player-wallet-idempotent");

		const first = await adjustWallet({
			actorUserId: "admin-wallet-idempotent",
			amount: 10_000,
			idempotencyKey: "manual-credit-idempotency-test",
			type: "credit",
			userId: "player-wallet-idempotent",
		});
		const second = await adjustWallet({
			actorUserId: "admin-wallet-idempotent",
			amount: 10_000,
			idempotencyKey: "manual-credit-idempotency-test",
			type: "credit",
			userId: "player-wallet-idempotent",
		});
		const ledger = await listLedgerEntries({ userId: "player-wallet-idempotent" });
		const auditRows = await db.select().from(domainSchema.auditLogs);

		expect(first.idempotent).toBe(false);
		expect(second.idempotent).toBe(true);
		expect(first.wallet.balance).toBe(10_000);
		expect(second.wallet.balance).toBe(10_000);
		expect(ledger).toHaveLength(1);
		expect(auditRows).toHaveLength(1);
	});
});
