import type { DailyReport } from "@/entities/operations/types";
import { downloadCsv } from "@/shared/export/csv";

export function exportDailyReport(date: string, report: DailyReport) {
	downloadCsv(
		`daily-report-${date}.csv`,
		["section", "metric", "value"],
		[
			["range", "startAt", report.range.startAt],
			["range", "endAt", report.range.endAt],
			["accounting", "walletLiability", report.accounting.walletLiability],
			["accounting", "ledgerCredits", report.accounting.ledgerCredits],
			["accounting", "ledgerDebits", report.accounting.ledgerDebits],
			[
				"accounting",
				"netLedgerMovement",
				report.accounting.netLedgerMovement,
			],
			["accounting", "manualCredits", report.accounting.manualCredits],
			["accounting", "manualDebits", report.accounting.manualDebits],
			["accounting", "betDebits", report.accounting.betDebits],
			["accounting", "betRefunds", report.accounting.betRefunds],
			[
				"accounting",
				"settlementCredits",
				report.accounting.settlementCredits,
			],
			["bets", "total", report.bets.total],
			["bets", "pending", report.bets.pending],
			["bets", "won", report.bets.won],
			["bets", "lost", report.bets.lost],
			["bets", "cancelled", report.bets.cancelled],
			["bets", "uniqueUsers", report.bets.uniqueUsers],
			["bets", "totalStake", report.bets.totalStake],
			["bets", "totalPayout", report.bets.totalPayout],
			["money", "depositAmount", report.money.depositAmount],
			["money", "withdrawalAmount", report.money.withdrawalAmount],
			["money", "netCash", report.money.netCash],
			["operations", "grossGamingResult", report.operations.grossGamingResult],
			["operations", "pendingDeposits", report.operations.pendingDeposits],
			["operations", "pendingWithdrawals", report.operations.pendingWithdrawals],
			["operations", "pendingMaxPayout", report.operations.pendingMaxPayout],
			["operations", "pendingWithdrawalAmount", report.operations.pendingWithdrawalAmount],
			["operations", "safeBuffer", report.operations.safeBuffer],
			["treasury", "actualCash", report.treasury.actualCash],
			["operations", "newUsers", report.operations.newUsers],
			["draws", "open", report.draws.open],
			["draws", "closed", report.draws.closed],
			["draws", "resulted", report.draws.resulted],
			["draws", "settledToday", report.draws.settledToday],
		],
	);
}
