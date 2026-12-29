import { Link } from "@tanstack/react-router";
import {
	ArrowDownRight,
	ArrowUpRight,
	Download,
	Ticket,
	Users,
	WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DailyReport } from "@/entities/operations/types";
import { MetricCard } from "./metric-card";
import { Panel } from "./panel";
import { ReportSummary } from "./report-summary";
import { StatTile } from "./stat-tile";
import { exportDailyReport } from "../utils/daily-report-export";
import { formatAmount } from "../utils/report-formatters";

export function ReportSection({
	date,
	report,
	snapshot,
}: {
	date: string;
	report: DailyReport;
	snapshot?: DailyReport;
}) {
	const ggrPositive = report.operations.grossGamingResult >= 0;
	const GgrIcon = ggrPositive ? ArrowUpRight : ArrowDownRight;
	const pendingQueue =
		report.operations.pendingDeposits + report.operations.pendingWithdrawals;

	return (
		<div className="space-y-4">
			<div className="flex justify-end">
				<Button
					onClick={() => exportDailyReport(date, snapshot ?? report)}
					type="button"
					variant="outline"
				>
					<Download className="size-4" />
					<span>Export CSV</span>
				</Button>
			</div>

			<ReportSummary ggrPositive={ggrPositive} report={report} />

			<div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
				<MetricCard
					detail={`${report.bets.total} total bets`}
					icon={Ticket}
					label="Total stake"
					tone={report.bets.totalStake > 0 ? "warning" : "neutral"}
					value={formatAmount(report.bets.totalStake)}
				/>
				<MetricCard
					detail={`${report.bets.won} winning bets`}
					icon={WalletCards}
					label="Total payout"
					tone={report.bets.totalPayout > 0 ? "danger" : "neutral"}
					value={formatAmount(report.bets.totalPayout)}
				/>
				<MetricCard
					detail="Stake minus payout"
					icon={GgrIcon}
					label="Gross gaming result"
					tone={ggrPositive ? "success" : "danger"}
					value={formatAmount(report.operations.grossGamingResult)}
				/>
				<MetricCard
					detail={`${report.operations.newUsers} new users`}
					icon={Users}
					label="Betting users"
					value={String(report.bets.uniqueUsers)}
				/>
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<Panel
					action={
						<Button asChild size="sm" variant="outline">
							<Link search={{ status: "pending" }} to="/bets">
								Pending bets
							</Link>
						</Button>
					}
					subtitle="Ticket state for the selected business day."
					title="Bet performance"
				>
					<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
						<StatTile label="Total" value={String(report.bets.total)} />
						<StatTile label="Pending" value={String(report.bets.pending)} />
						<StatTile label="Won" value={String(report.bets.won)} />
						<StatTile label="Lost" value={String(report.bets.lost)} />
					</div>
				</Panel>

				<Panel
					action={
						<Button asChild size="sm" variant="outline">
							<Link
								search={{
									requestStatus: "pending",
									requestType: "withdrawal",
								}}
								to="/wallets"
							>
								Pending withdrawals
							</Link>
						</Button>
					}
					subtitle="Approved cash movement and outstanding wallet queue."
					title="Money movement"
				>
					<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
						<StatTile
							detail={`${report.money.approvedDeposits} approved`}
							label="Deposits"
							value={formatAmount(report.money.depositAmount)}
						/>
						<StatTile
							detail={`${report.money.approvedWithdrawals} approved`}
							label="Withdrawals"
							value={formatAmount(report.money.withdrawalAmount)}
						/>
						<StatTile
							label="Net cash"
							value={formatAmount(report.money.netCash)}
						/>
						<StatTile
							detail={`${report.operations.pendingDeposits} deposits / ${report.operations.pendingWithdrawals} withdrawals`}
							label="Pending queue"
							value={String(pendingQueue)}
						/>
					</div>
				</Panel>
			</div>

			<Panel
				subtitle="Actual payment-account cash less current obligations and maximum unresolved bet exposure."
				title="Treasury safety"
			>
				<div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
					<StatTile label="Actual cash" value={formatAmount(report.treasury.actualCash)} />
					<StatTile detail="All player wallet balances" label="Player liability" value={formatAmount(report.accounting.walletLiability)} />
					<StatTile detail="Not yet approved" label="Pending withdrawals" value={formatAmount(report.operations.pendingWithdrawalAmount)} />
					<StatTile detail="Cash minus liabilities and risk" label="Safe buffer" value={formatAmount(report.operations.safeBuffer)} />
				</div>
			</Panel>

			<Panel
				subtitle="Current risk is shown separately from the selected day's completed results."
				title="Operational snapshot"
			>
				<div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-6">
					<StatTile
						label="New users"
						value={String(report.operations.newUsers)}
					/>
					<StatTile label="Open draws" value={String(report.draws.open)} />
					<StatTile label="Closed draws" value={String(report.draws.closed)} />
					<StatTile label="Resulted" value={String(report.draws.resulted)} />
					<StatTile
						label="Settled today"
						value={String(report.draws.settledToday)}
					/>
					<StatTile
						detail="If every pending ticket won now"
						label="Max pending payout"
						value={formatAmount(report.operations.pendingMaxPayout)}
					/>
				</div>
			</Panel>

			<Panel
				subtitle="Use these values for daily close and ledger reconciliation."
				title="Accounting controls"
			>
				<div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-5">
					<StatTile
						label="Wallet liability"
						value={formatAmount(report.accounting.walletLiability)}
					/>
					<StatTile
						detail="Positive ledger entries"
						label="Ledger credits"
						value={formatAmount(report.accounting.ledgerCredits)}
					/>
					<StatTile
						detail="Negative ledger entries"
						label="Ledger debits"
						value={formatAmount(report.accounting.ledgerDebits)}
					/>
					<StatTile
						label="Net ledger"
						value={formatAmount(report.accounting.netLedgerMovement)}
					/>
					<StatTile
						label="Settlement credits"
						value={formatAmount(report.accounting.settlementCredits)}
					/>
					<StatTile
						label="Manual credits"
						value={formatAmount(report.accounting.manualCredits)}
					/>
					<StatTile
						label="Manual debits"
						value={formatAmount(report.accounting.manualDebits)}
					/>
					<StatTile
						label="Bet debits"
						value={formatAmount(report.accounting.betDebits)}
					/>
					<StatTile
						label="Bet refunds"
						value={formatAmount(report.accounting.betRefunds)}
					/>
					<StatTile
						detail="Cash in minus cash out"
						label="Net cash"
						value={formatAmount(report.money.netCash)}
					/>
				</div>
			</Panel>
		</div>
	);
}
