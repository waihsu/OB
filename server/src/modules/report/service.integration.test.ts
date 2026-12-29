import { describe, expect } from "bun:test";
import { eq } from "drizzle-orm";
import {
	createTestUser,
	expectRejectsWithMessage,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";
import {
	getDailyReport,
	getDailyReportSignoff,
	signOffDailyReport,
} from "./service";

describe("report service integration", () => {
	integrationTest("includes accounting ledger controls in the daily report", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const user = await createTestUser("report-player");
		const startAt = new Date("2026-06-18T00:00:00.000Z");
		const endAt = new Date("2026-06-19T00:00:00.000Z");

		await db.insert(domainSchema.wallets).values({
			balance: 7_500,
			userId: user.id,
		});
		await db.insert(domainSchema.ledgerEntries).values([
			{
				amount: 10_000,
				balanceAfter: 10_000,
				createdAt: new Date("2026-06-18T01:00:00.000Z"),
				id: "report-ledger-manual-credit",
				referenceId: "manual-credit-1",
				referenceType: "manual_adjustment",
				type: "manual_credit",
				userId: user.id,
			},
			{
				amount: -2_000,
				balanceAfter: 8_000,
				createdAt: new Date("2026-06-18T02:00:00.000Z"),
				id: "report-ledger-bet-debit",
				referenceId: "bet-1",
				referenceType: "bet",
				type: "bet_debit",
				userId: user.id,
			},
			{
				amount: 500,
				balanceAfter: 8_500,
				createdAt: new Date("2026-06-18T03:00:00.000Z"),
				id: "report-ledger-bet-refund",
				referenceId: "bet-2",
				referenceType: "bet",
				type: "bet_refund",
				userId: user.id,
			},
			{
				amount: 1_500,
				balanceAfter: 10_000,
				createdAt: new Date("2026-06-18T04:00:00.000Z"),
				id: "report-ledger-settlement-credit",
				referenceId: "draw-1",
				referenceType: "draw",
				type: "settlement_credit",
				userId: user.id,
			},
			{
				amount: -2_500,
				balanceAfter: 7_500,
				createdAt: new Date("2026-06-18T05:00:00.000Z"),
				id: "report-ledger-manual-debit",
				referenceId: "manual-debit-1",
				referenceType: "manual_adjustment",
				type: "manual_debit",
				userId: user.id,
			},
		]);

		const report = await getDailyReport({ endAt, startAt });

		expect(report.accounting).toEqual({
			betDebits: 2_000,
			betRefunds: 500,
			ledgerCredits: 12_000,
			ledgerDebits: 4_500,
			manualCredits: 10_000,
			manualDebits: 2_500,
			netLedgerMovement: 7_500,
			settlementCredits: 1_500,
			walletLiability: 7_500,
		});
	});

	integrationTest("locks a daily report sign-off with snapshot and audit log", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const user = await createTestUser("report-admin");
		const startAt = new Date("2026-06-18T00:00:00.000Z");
		const endAt = new Date("2026-06-19T00:00:00.000Z");

		await db.insert(domainSchema.wallets).values({
			balance: 12_500,
			userId: user.id,
		});

		const signoff = await signOffDailyReport(
			{
				endAt,
				note: "Closed and reconciled",
				reportDate: "2026-06-18",
				startAt,
			},
			{
				actorUserId: user.id,
				ipAddress: "127.0.0.1",
				userAgent: "bun-test",
			},
		);

		expect(signoff.reportDate).toBe("2026-06-18");
		expect(signoff.note).toBe("Closed and reconciled");
		expect(signoff.signedByUserId).toBe(user.id);
		expect(signoff.snapshot).toMatchObject({
			accounting: {
				walletLiability: 12_500,
			},
			range: {
				endAt: endAt.toISOString(),
				startAt: startAt.toISOString(),
			},
		});

		const saved = await getDailyReportSignoff("2026-06-18");
		expect(saved?.reportDate).toBe("2026-06-18");

		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "report.daily.signoff"));

		expect(auditRows).toHaveLength(1);
		expect(auditRows[0]?.actorUserId).toBe(user.id);
		expect(auditRows[0]?.entityId).toBe("2026-06-18");

		await expectRejectsWithMessage(
			signOffDailyReport(
				{
					endAt,
					reportDate: "2026-06-18",
					startAt,
				},
				{ actorUserId: user.id },
			),
			"already been signed off",
		);
	});
});
