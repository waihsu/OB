import { eq } from "drizzle-orm";
import { describe, expect } from "bun:test";
import {
	createTestUser,
	expectRejectsWithMessage,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";

describe("wallet request service integration", () => {
	integrationTest("creates deposit requests and lists player requests", async () => {
		const {
			createWalletRequest,
			listPlayerWalletRequests,
		} = await import("./service");
		const { updatePaymentAccounts } = await import("../payment-account/service");

		await createTestUser("player-wallet-request-list");
		await createTestUser("admin-wallet-request-list-config");
		const { db, domainSchema } = await loadIntegrationDb();
		await db.insert(domainSchema.walletProofUploads).values({
			key: "wallet-request-kpay-proof",
			url: "https://utfs.io/f/kpay-proof.png",
			userId: "player-wallet-request-list",
		});
		await updatePaymentAccounts(
			{
				accounts: [
					{
						accountName: "Admin KPay",
						enabled: true,
						id: "wallet-request-kpay",
						instructions: "Send to this account only",
						label: "Primary KPay",
						method: "kpay",
						phone: "09999999999",
					},
				],
			},
			{ actorUserId: "admin-wallet-request-list-config" },
		);

		const request = await createWalletRequest(
			{
				amount: 5_000,
				note: "kpay deposit",
				paymentAccountId: "wallet-request-kpay",
				paymentAccountName: "Forged Account",
				paymentMethod: "kpay",
				paymentPhone: "09123456789",
				paymentProofKey: "wallet-request-kpay-proof",
				paymentReference: "123456",
				senderAccountName: "Player Sender",
				senderPhone: "09777777777",
				type: "deposit",
				userId: "player-wallet-request-list",
			},
			{ actorUserId: "player-wallet-request-list" },
		);
		const requests = await listPlayerWalletRequests("player-wallet-request-list");

		expect(request.status).toBe("pending");
		expect(requests).toHaveLength(1);
		expect(requests[0]?.id).toBe(request.id);
		expect(requests[0]?.note).toBe("kpay deposit");
		expect(requests[0]?.paymentMethod).toBe("kpay");
		expect(requests[0]?.paymentPhone).toBe("09999999999");
		expect(requests[0]?.paymentAccountName).toBe("Admin KPay");
		expect(requests[0]?.paymentReference).toBe("123456");
		expect(requests[0]?.senderAccountName).toBe("Player Sender");
		expect(requests[0]?.senderPhone).toBe("09777777777");
	});

	integrationTest("returns the original digital deposit for an idempotent retry", async () => {
		const { createWalletRequest } = await import("./service");
		const { updatePaymentAccounts } = await import("../payment-account/service");
		const playerId = "player-wallet-request-idempotent";
		const adminId = "admin-wallet-request-idempotent-config";
		await createTestUser(playerId);
		await createTestUser(adminId);
		const { db, domainSchema } = await loadIntegrationDb();
		await db.insert(domainSchema.walletProofUploads).values({
			key: "wallet-request-idempotent-proof",
			url: "https://utfs.io/f/idempotent-proof.png",
			userId: playerId,
		});
		await updatePaymentAccounts(
			{
				accounts: [
					{
						accountName: "Admin KPay",
						enabled: true,
						id: "wallet-request-idempotent-kpay",
						instructions: "Send to this account only",
						label: "Primary KPay",
						method: "kpay",
						phone: "09999999999",
					},
				],
			},
			{ actorUserId: adminId },
		);
		const input = {
			amount: 5_000,
			idempotencyKey: "deposit-retry-key-123",
			paymentAccountId: "wallet-request-idempotent-kpay",
			paymentMethod: "kpay" as const,
			paymentProofKey: "wallet-request-idempotent-proof",
			paymentReference: "112233",
			senderAccountName: "Player Sender",
			senderPhone: "09777777777",
			type: "deposit" as const,
			userId: playerId,
		};

		const first = await createWalletRequest(input, { actorUserId: playerId });
		const retry = await createWalletRequest(input, { actorUserId: playerId });
		const requests = await db
			.select()
			.from(domainSchema.walletRequests)
			.where(eq(domainSchema.walletRequests.userId, playerId));

		expect(first.idempotent).toBe(false);
		expect(retry.idempotent).toBe(true);
		expect(retry.id).toBe(first.id);
		expect(requests).toHaveLength(1);
	});

	integrationTest("rejects duplicate digital deposit proof fingerprints", async () => {
		const { createWalletRequest } = await import("./service");
		const { updatePaymentAccounts } = await import("../payment-account/service");

		await createTestUser("player-wallet-request-duplicate-a");
		await createTestUser("player-wallet-request-duplicate-b");
		await createTestUser("admin-wallet-request-duplicate-config");
		const { db, domainSchema } = await loadIntegrationDb();
		await db.insert(domainSchema.walletProofUploads).values([
			{
				key: "wallet-request-wave-proof-a",
				url: "https://utfs.io/f/wave-proof-a.png",
				userId: "player-wallet-request-duplicate-a",
			},
			{
				key: "wallet-request-wave-proof-b",
				url: "https://utfs.io/f/wave-proof-b.png",
				userId: "player-wallet-request-duplicate-b",
			},
		]);
		await updatePaymentAccounts(
			{
				accounts: [
					{
						accountName: "Admin WavePay",
						enabled: true,
						id: "wallet-request-wave-duplicate",
						instructions: "Use this WavePay account only",
						label: "Main WavePay",
						method: "wavepay",
						phone: "09700000000",
					},
				],
			},
			{ actorUserId: "admin-wallet-request-duplicate-config" },
		);

		await createWalletRequest(
			{
				amount: 5_000,
				paymentAccountId: "wallet-request-wave-duplicate",
				paymentMethod: "wavepay",
				paymentProofKey: "wallet-request-wave-proof-a",
				paymentReference: "654321",
				senderAccountName: "First Sender",
				senderPhone: "09711111111",
				type: "deposit",
				userId: "player-wallet-request-duplicate-a",
			},
			{ actorUserId: "player-wallet-request-duplicate-a" },
		);

		await expectRejectsWithMessage(
			createWalletRequest(
				{
					amount: 5_000,
					paymentAccountId: "wallet-request-wave-duplicate",
					paymentMethod: "wavepay",
					paymentProofKey: "wallet-request-wave-proof-b",
					paymentReference: "654321",
					senderAccountName: "Second Sender",
					senderPhone: "09711111111",
					type: "deposit",
					userId: "player-wallet-request-duplicate-b",
				},
				{ actorUserId: "player-wallet-request-duplicate-b" },
			),
			"This deposit proof has already been submitted",
		);
	});

	integrationTest("rejects digital payment requests when admin account is unavailable", async () => {
		const { createWalletRequest } = await import("./service");
		const { updatePaymentAccounts } = await import("../payment-account/service");

		await createTestUser("player-wallet-request-disabled-payment");
		await createTestUser("admin-wallet-request-disabled-payment");
		await updatePaymentAccounts(
			{
				accounts: [],
			},
			{ actorUserId: "admin-wallet-request-disabled-payment" },
		);

		await expectRejectsWithMessage(
			createWalletRequest(
				{
					amount: 5_000,
					paymentMethod: "kpay",
					type: "deposit",
					userId: "player-wallet-request-disabled-payment",
				},
				{ actorUserId: "player-wallet-request-disabled-payment" },
			),
			"kpay payment account is not available",
		);
	});

	integrationTest("rejects deposit requests below the minimum amount", async () => {
		const { createWalletRequest } = await import("./service");

		await createTestUser("player-wallet-request-minimum-deposit");

		await expectRejectsWithMessage(
			createWalletRequest(
				{
					amount: 999,
					paymentMethod: "cash",
					type: "deposit",
					userId: "player-wallet-request-minimum-deposit",
				},
				{ actorUserId: "player-wallet-request-minimum-deposit" },
			),
			"Minimum deposit amount is 1000",
		);
	});

	integrationTest("applies editable per-request and daily wallet limits", async () => {
		const { getWalletTransactionLimits, updateWalletTransactionLimits } = await import("./limits");
		const { createWalletRequest } = await import("./service");
		const { db, domainSchema } = await loadIntegrationDb();
		const adminId = "admin-wallet-limits-config";
		const playerId = "player-wallet-limits-config";
		await createTestUser(adminId);
		await createTestUser(playerId);

		const defaults = await getWalletTransactionLimits();
		expect(defaults.depositMin).toBe(1_000);
		expect(defaults.depositMax).toBe(1_000_000);
		expect(defaults.depositDailyMax).toBe(5_000_000);

		const saved = await updateWalletTransactionLimits({
			betCancelFeePercent: 0,
			depositDailyMax: 2_000,
			depositMax: 2_000,
			depositMin: 1_000,
			withdrawalDailyMax: 3_000,
			withdrawalMax: 2_000,
			withdrawalMin: 1_000,
		}, { actorUserId: adminId });
		expect(saved.depositDailyMax).toBe(2_000);

		const concurrentRequests = await Promise.allSettled([
			createWalletRequest(
				{ amount: 1_500, type: "deposit", userId: playerId },
				{ actorUserId: playerId },
			),
			createWalletRequest(
				{ amount: 1_500, type: "deposit", userId: playerId },
				{ actorUserId: playerId },
			),
		]);
		expect(concurrentRequests.filter((result) => result.status === "fulfilled")).toHaveLength(1);
		expect(concurrentRequests.filter((result) => result.status === "rejected")).toHaveLength(1);
		await expectRejectsWithMessage(
			createWalletRequest(
				{ amount: 2_001, type: "deposit", userId: playerId },
				{ actorUserId: playerId },
			),
			"Maximum deposit amount is 2000",
		);
		const rows = await db
			.select()
			.from(domainSchema.walletRequests)
			.where(eq(domainSchema.walletRequests.userId, playerId));
		expect(rows).toHaveLength(1);
		expect(rows[0]?.amount).toBe(1_500);
	});

	integrationTest("rejects deposit transaction references that are not last 6 digits", async () => {
		const { createWalletRequest } = await import("./service");
		const { updatePaymentAccounts } = await import("../payment-account/service");

		await createTestUser("player-wallet-request-invalid-last6");
		await createTestUser("admin-wallet-request-invalid-last6");
		await updatePaymentAccounts(
			{
				accounts: [
					{
						accountName: "Admin KPay",
						enabled: true,
						id: "wallet-request-invalid-last6",
						instructions: "Send to this account only",
						label: "Primary KPay",
						method: "kpay",
						phone: "09999999999",
					},
				],
			},
			{ actorUserId: "admin-wallet-request-invalid-last6" },
		);

		await expectRejectsWithMessage(
			createWalletRequest(
				{
					amount: 5_000,
					paymentAccountId: "wallet-request-invalid-last6",
					paymentMethod: "kpay",
					paymentProofUrl: "https://utfs.io/f/kpay-proof.png",
					paymentReference: "KPAY-123",
					senderAccountName: "Player Sender",
					senderPhone: "09777777777",
					type: "deposit",
					userId: "player-wallet-request-invalid-last6",
				},
				{ actorUserId: "player-wallet-request-invalid-last6" },
			),
			"Transaction ID last 6 digits must be exactly 6 numbers",
		);
	});

	integrationTest("ignores player supplied payment account fields for cash requests", async () => {
		const {
			createWalletRequest,
			listPlayerWalletRequests,
		} = await import("./service");

		await createTestUser("player-wallet-request-cash-fields");

		const request = await createWalletRequest(
			{
				amount: 5_000,
				paymentAccountName: "Fake Receiver",
				paymentMethod: "cash",
				paymentPhone: "09999999999",
				type: "deposit",
				userId: "player-wallet-request-cash-fields",
			},
			{ actorUserId: "player-wallet-request-cash-fields" },
		);
		const requests = await listPlayerWalletRequests(
			"player-wallet-request-cash-fields",
		);

		expect(request.paymentAccountName).toBeNull();
		expect(request.paymentPhone).toBeNull();
		expect(requests[0]?.paymentAccountName).toBeNull();
		expect(requests[0]?.paymentPhone).toBeNull();
	});

	integrationTest("rejects withdrawal requests when balance is insufficient", async () => {
		const { createWalletRequest } = await import("./service");

		await createTestUser("player-wallet-request-insufficient");

		await expectRejectsWithMessage(
			createWalletRequest(
				{
					amount: 1_000,
					type: "withdrawal",
					userId: "player-wallet-request-insufficient",
				},
				{ actorUserId: "player-wallet-request-insufficient" },
			),
			"Wallet balance is insufficient",
		);
	});

	integrationTest("reserves pending withdrawals when concurrent requests arrive", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { adjustWallet } = await import("../wallet/service");
		const { createWalletRequest } = await import("./service");
		const userId = "player-wallet-request-concurrent-reserve";
		await createTestUser("admin-wallet-request-concurrent-reserve");
		await createTestUser(userId);
		await adjustWallet({
			actorUserId: "admin-wallet-request-concurrent-reserve",
			amount: 10_000,
			type: "credit",
			userId,
		});

		const results = await Promise.allSettled([
			createWalletRequest(
				{ amount: 7_000, type: "withdrawal", userId },
				{ actorUserId: userId },
			),
			createWalletRequest(
				{ amount: 7_000, type: "withdrawal", userId },
				{ actorUserId: userId },
			),
		]);
		const requests = await db
			.select()
			.from(domainSchema.walletRequests)
			.where(eq(domainSchema.walletRequests.userId, userId));

		expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
		expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
		expect(requests.filter((request) => request.status === "pending")).toHaveLength(1);
		expect(requests[0]?.amount).toBe(7_000);
	});

	integrationTest("assigns an enabled operator account for digital withdrawals", async () => {
		const { createWalletRequest } = await import("./service");
		const { adjustWallet } = await import("../wallet/service");
		const { updatePaymentAccounts } = await import("../payment-account/service");

		await createTestUser("player-wallet-request-digital-withdrawal");
		await createTestUser("admin-wallet-request-digital-withdrawal");
		await adjustWallet({
			actorUserId: "admin-wallet-request-digital-withdrawal",
			amount: 1_000,
			type: "credit",
			userId: "player-wallet-request-digital-withdrawal",
		});
		await updatePaymentAccounts(
			{
				accounts: [
					{
						accountName: "OB KPay",
						enabled: true,
						id: "wallet-request-withdrawal-kpay",
						instructions: "Operations payout account",
						label: "KPay main",
						method: "kpay",
						phone: "09999999999",
					},
				],
			},
			{ actorUserId: "admin-wallet-request-digital-withdrawal" },
		);

		const request = await createWalletRequest(
			{
				amount: 1_000,
				paymentMethod: "kpay",
				senderAccountName: "Player recipient",
				senderPhone: "09777777777",
				type: "withdrawal",
				userId: "player-wallet-request-digital-withdrawal",
			},
			{ actorUserId: "player-wallet-request-digital-withdrawal" },
		);

		expect(request.paymentAccountId).toBe("wallet-request-withdrawal-kpay");
		expect(request.paymentAccountName).toBe("OB KPay");
		expect(request.paymentPhone).toBe("09999999999");
	});

	integrationTest("approves deposits and records wallet, ledger, and audit rows", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { createWalletRequest, reviewWalletRequest } = await import("./service");

		await createTestUser("admin-wallet-request-approve");
		await createTestUser("player-wallet-request-approve");

		const request = await createWalletRequest(
			{
				amount: 7_500,
				type: "deposit",
				userId: "player-wallet-request-approve",
			},
			{ actorUserId: "player-wallet-request-approve" },
		);
		const result = await reviewWalletRequest(
			request.id,
			{ decision: "approve", reviewNote: "received" },
			{ actorUserId: "admin-wallet-request-approve" },
		);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-wallet-request-approve"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.referenceId, request.id));
		const auditRows = await db.select().from(domainSchema.auditLogs);
		const treasuryRows = await db
			.select()
			.from(domainSchema.treasuryEntries)
			.where(eq(domainSchema.treasuryEntries.referenceId, request.id));

		expect(result.request?.status).toBe("approved");
		expect(result.wallet?.balance).toBe(7_500);
		expect(wallet?.balance).toBe(7_500);
		expect(ledgerRows).toHaveLength(1);
		expect(ledgerRows[0]?.type).toBe("manual_credit");
		expect(ledgerRows[0]?.amount).toBe(7_500);
		expect(treasuryRows).toHaveLength(1);
		expect(treasuryRows[0]?.type).toBe("player_deposit");
		expect(treasuryRows[0]?.amount).toBe(7_500);
		expect(auditRows.map((row) => row.action).sort()).toEqual([
			"wallet_request.approve",
			"wallet_request.create",
		]);
	});

	integrationTest("prevents double approval from moving wallet twice", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { createWalletRequest, reviewWalletRequest } = await import("./service");

		await createTestUser("admin-wallet-request-double-approve");
		await createTestUser("player-wallet-request-double-approve");

		const request = await createWalletRequest(
			{
				amount: 6_000,
				type: "deposit",
				userId: "player-wallet-request-double-approve",
			},
			{ actorUserId: "player-wallet-request-double-approve" },
		);

		await reviewWalletRequest(
			request.id,
			{ decision: "approve" },
			{ actorUserId: "admin-wallet-request-double-approve" },
		);
		await expectRejectsWithMessage(
			reviewWalletRequest(
				request.id,
				{ decision: "approve" },
				{ actorUserId: "admin-wallet-request-double-approve" },
			),
			"Only pending wallet requests can be reviewed",
		);

		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-wallet-request-double-approve"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.referenceId, request.id));
		const treasuryRows = await db
			.select()
			.from(domainSchema.treasuryEntries)
			.where(eq(domainSchema.treasuryEntries.referenceId, request.id));

		expect(wallet?.balance).toBe(6_000);
		expect(ledgerRows).toHaveLength(1);
	});

	integrationTest("rejects requests without moving wallet balance", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { createWalletRequest, reviewWalletRequest } = await import("./service");

		await createTestUser("admin-wallet-request-reject");
		await createTestUser("player-wallet-request-reject");

		const request = await createWalletRequest(
			{
				amount: 8_000,
				type: "deposit",
				userId: "player-wallet-request-reject",
			},
			{ actorUserId: "player-wallet-request-reject" },
		);
		const result = await reviewWalletRequest(
			request.id,
			{ decision: "reject", reviewNote: "not received" },
			{ actorUserId: "admin-wallet-request-reject" },
		);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-wallet-request-reject"))
			.limit(1);
		const ledgerRows = await db.select().from(domainSchema.ledgerEntries);
		const auditRows = await db.select().from(domainSchema.auditLogs);

		expect(result.request?.status).toBe("rejected");
		expect(wallet?.balance).toBe(0);
		expect(ledgerRows).toHaveLength(0);
		expect(auditRows.map((row) => row.action).sort()).toEqual([
			"wallet_request.create",
			"wallet_request.reject",
		]);
	});

	integrationTest("prevents review after a request is rejected", async () => {
		const { createWalletRequest, reviewWalletRequest } = await import("./service");

		await createTestUser("admin-wallet-request-review-after-reject");
		await createTestUser("player-wallet-request-review-after-reject");

		const request = await createWalletRequest(
			{
				amount: 5_000,
				type: "deposit",
				userId: "player-wallet-request-review-after-reject",
			},
			{ actorUserId: "player-wallet-request-review-after-reject" },
		);

		await reviewWalletRequest(
			request.id,
			{ decision: "reject" },
			{ actorUserId: "admin-wallet-request-review-after-reject" },
		);

		await expectRejectsWithMessage(
			reviewWalletRequest(
				request.id,
				{ decision: "approve" },
				{ actorUserId: "admin-wallet-request-review-after-reject" },
			),
			"Only pending wallet requests can be reviewed",
		);
	});

	integrationTest("approves withdrawals by debiting wallet balance", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { adjustWallet } = await import("../wallet/service");
		const { createWalletRequest, reviewWalletRequest } = await import("./service");

		await createTestUser("admin-wallet-request-withdrawal");
		await createTestUser("player-wallet-request-withdrawal");
		await adjustWallet({
			actorUserId: "admin-wallet-request-withdrawal",
			amount: 10_000,
			type: "credit",
			userId: "player-wallet-request-withdrawal",
		});

		const request = await createWalletRequest(
			{
				amount: 3_000,
				type: "withdrawal",
				userId: "player-wallet-request-withdrawal",
			},
			{ actorUserId: "player-wallet-request-withdrawal" },
		);
		const result = await reviewWalletRequest(
			request.id,
			{ decision: "approve", reviewNote: "paid out" },
			{ actorUserId: "admin-wallet-request-withdrawal" },
		);
		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, "player-wallet-request-withdrawal"))
			.limit(1);
		const ledgerRows = await db
			.select()
			.from(domainSchema.ledgerEntries)
			.where(eq(domainSchema.ledgerEntries.referenceId, request.id));
		const treasuryRows = await db
			.select()
			.from(domainSchema.treasuryEntries)
			.where(eq(domainSchema.treasuryEntries.referenceId, request.id));

		expect(result.request?.status).toBe("approved");
		expect(result.wallet?.balance).toBe(7_000);
		expect(wallet?.balance).toBe(7_000);
		expect(ledgerRows).toHaveLength(1);
		expect(ledgerRows[0]?.type).toBe("manual_debit");
		expect(ledgerRows[0]?.amount).toBe(-3_000);
		expect(treasuryRows).toHaveLength(1);
		expect(treasuryRows[0]?.type).toBe("player_withdrawal");
		expect(treasuryRows[0]?.amount).toBe(-3_000);
	});

	integrationTest("lets players cancel their own pending requests", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const {
			cancelWalletRequest,
			createWalletRequest,
			listPlayerWalletRequests,
		} = await import("./service");

		await createTestUser("player-wallet-request-cancel");

		const request = await createWalletRequest(
			{
				amount: 4_000,
				type: "deposit",
				userId: "player-wallet-request-cancel",
			},
			{ actorUserId: "player-wallet-request-cancel" },
		);
		const cancelled = await cancelWalletRequest(request.id, {
			actorUserId: "player-wallet-request-cancel",
		});
		const requests = await listPlayerWalletRequests("player-wallet-request-cancel");
		const auditRows = await db.select().from(domainSchema.auditLogs);

		expect(cancelled?.status).toBe("cancelled");
		expect(requests).toHaveLength(1);
		expect(requests[0]?.status).toBe("cancelled");
		expect(auditRows.map((row) => row.action).sort()).toEqual([
			"wallet_request.cancel",
			"wallet_request.create",
		]);
	});

	integrationTest("prevents players from cancelling the same request twice", async () => {
		const { cancelWalletRequest, createWalletRequest } = await import("./service");

		await createTestUser("player-wallet-request-double-cancel");

		const request = await createWalletRequest(
			{
				amount: 4_000,
				type: "deposit",
				userId: "player-wallet-request-double-cancel",
			},
			{ actorUserId: "player-wallet-request-double-cancel" },
		);

		await cancelWalletRequest(request.id, {
			actorUserId: "player-wallet-request-double-cancel",
		});

		await expectRejectsWithMessage(
			cancelWalletRequest(request.id, {
				actorUserId: "player-wallet-request-double-cancel",
			}),
			"Only pending wallet requests can be cancelled",
		);
	});
});
