import { describe, expect } from "bun:test";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";

describe("payment account service integration", () => {
	integrationTest("provides disabled KPay and WavePay setup templates by default", async () => {
		const { getPaymentAccounts } = await import("./service");
		const result = await getPaymentAccounts();

		expect(result.accounts.map((account) => account.method).sort()).toEqual([
			"kpay",
			"wavepay",
		]);
		expect(result.accounts.every((account) => !account.enabled)).toBe(true);
		expect(result.accounts.every((account) => !account.phone)).toBe(true);
	});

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

	integrationTest("does not allow incomplete payment accounts to be enabled", async () => {
		const { updatePaymentAccounts } = await import("./service");
		await createTestUser("admin-payment-account-incomplete");

		await expect(
			updatePaymentAccounts(
				{
					accounts: [
						{
							accountName: "",
							enabled: true,
							id: "incomplete-kpay",
							instructions: "",
							label: "KPay",
							method: "kpay",
							phone: "not-a-phone",
						},
					],
				},
				{ actorUserId: "admin-payment-account-incomplete" },
			),
		).rejects.toThrow("valid Myanmar phone number");
	});
});
