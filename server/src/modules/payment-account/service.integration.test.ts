import { describe, expect } from "bun:test";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";

describe("payment account service integration", () => {
	integrationTest("saves payment accounts and records an audit row", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { getPaymentAccounts, updatePaymentAccounts } = await import(
			"./service"
		);

		await createTestUser("admin-payment-accounts");

		await updatePaymentAccounts(
			{
				accounts: [
					{
						accountName: "OB KPay",
						enabled: true,
						id: "payment-kpay-main",
						instructions: "Use the transaction id as reference.",
						label: "Main KPay",
						method: "kpay",
						phone: "09123456789",
					},
					{
						accountName: "OB Wave",
						enabled: false,
						id: "payment-wave-main",
						instructions: "",
						label: "Wave backup",
						method: "wavepay",
						phone: "",
					},
				],
			},
			{ actorUserId: "admin-payment-accounts" },
		);

		const accounts = await getPaymentAccounts();
		const auditRows = await db.select().from(domainSchema.auditLogs);

		expect(accounts.accounts[0]?.enabled).toBe(true);
		expect(accounts.accounts[0]?.phone).toBe("09123456789");
		expect(accounts.accounts[1]?.enabled).toBe(false);
		expect(auditRows[0]?.action).toBe("payment_accounts.update");
	});
});
