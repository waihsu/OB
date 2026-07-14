import {
	AlertTriangle,
	Banknote,
	Clock3,
	ReceiptText,
	Ticket,
	WalletCards,
} from "lucide-react";
import { AuditRows, BetRows, DrawRows, LedgerRows } from "./components/dashboard-rows";
import { ErrorState } from "./components/error-state";
import { MetricCard } from "./components/metric-card";
import { OperationalAlerts } from "./components/operational-alerts";
import { Panel } from "./components/panel";
import { SummaryStrip } from "./components/summary-strip";
import { FinanceTrendChart } from "./components/finance-trend-chart";
import { FinancialHealth } from "./components/financial-health";
import { useDashboardData } from "./hooks/use-dashboard-data";
import { formatAmount } from "./utils/dashboard-formatters";

export function DashboardPage() {
	const {
		alertCount,
		audit,
		awaitingSettlement,
		bets,
		draws,
		hasActionRequired,
		hasLoadError,
		highValuePendingBets,
		ledger,
		ledgerTotal,
		openDraws,
		pendingBets,
		pendingExposure,
		walletRequests,
	} = useDashboardData();

	return (
		<div className="min-w-0 space-y-4">
			<section className="ops-card min-w-0 overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Operations command</div>
						<h2 className="ops-title mt-1 font-semibold">Executive dashboard</h2>
					</div>
					<div className="inline-flex w-fit items-center rounded-sm border border-white/10 bg-white/7 px-2.5 py-1 text-xs text-muted-foreground">
						{hasActionRequired ? "Action required" : "All queues clear"}
					</div>
				</div>
				<SummaryStrip
					alertCount={alertCount}
					exposure={pendingExposure}
					openDraws={openDraws.length}
					pendingBets={pendingBets.length}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-4">
					<MetricCard
						detail="Bettable now"
						href="/draws"
						icon={Clock3}
						label="Open draws"
						tone={openDraws.length > 0 ? "success" : "neutral"}
						value={String(openDraws.length)}
					/>
					<MetricCard
						detail="Awaiting result"
						href="/bets"
						icon={Ticket}
						label="Pending bets"
						tone={pendingBets.length > 0 ? "warning" : "neutral"}
						value={String(pendingBets.length)}
					/>
					<MetricCard
						detail="Resulted draws"
						href="/draws"
						icon={Clock3}
						label="Awaiting settlement"
						tone={awaitingSettlement.length > 0 ? "warning" : "neutral"}
						value={String(awaitingSettlement.length)}
					/>
					<MetricCard
						detail="Open stake value"
						href="/bets"
						icon={Banknote}
						label="Exposure"
						tone={pendingExposure > 0 ? "warning" : "neutral"}
						value={formatAmount(pendingExposure)}
					/>
					<MetricCard
						detail="Deposits/withdrawals"
						href="/wallets"
						icon={WalletCards}
						label="Pending wallets"
						tone={walletRequests.length > 0 ? "warning" : "neutral"}
						value={String(walletRequests.length)}
					/>
					<MetricCard
						detail="Latest ledger page"
						href="/ledger"
						icon={WalletCards}
						label="Ledger delta"
						tone={ledgerTotal >= 0 ? "success" : "danger"}
						value={formatAmount(ledgerTotal)}
					/>
					<MetricCard
						detail="Recent audit logs"
						href="/audit"
						icon={ReceiptText}
						label="Audit events"
						value={String(audit.length)}
					/>
					<MetricCard
						detail="At or above 100,000"
						href="/risk"
						icon={AlertTriangle}
						label="High value"
						tone={highValuePendingBets.length > 0 ? "danger" : "neutral"}
						value={String(highValuePendingBets.length)}
					/>
				</div>
			</section>

			{hasLoadError ? (
				<ErrorState message="Admin data could not be loaded. Sign in with an active admin profile and check the server." />
			) : null}

			<FinancialHealth />
			<FinanceTrendChart />

			<section className="space-y-3">
				<div><div className="ops-eyebrow">Action queue</div><h2 className="ops-title mt-1">Operations requiring review</h2></div>
				<OperationalAlerts bets={bets} draws={draws} walletRequests={walletRequests} />
			</section>

			<section className="space-y-3">
				<div><div className="ops-eyebrow">Live operations</div><h2 className="ops-title mt-1">Draws and bet activity</h2></div>
				<div className="grid min-w-0 gap-4 xl:grid-cols-2">
					<Panel title="Operations overview"><DrawRows rows={draws} /></Panel>
					<Panel subtitle="Latest bet stream by number and exposure." title="Realtime activity"><BetRows rows={bets} /></Panel>
				</div>
			</section>

			<section className="space-y-3"><div><div className="ops-eyebrow">Traceability</div><h2 className="ops-title mt-1">Financial and audit detail</h2></div><div className="grid min-w-0 gap-4 xl:grid-cols-2">
				<Panel subtitle="Most recent wallet and bet ledger movements." title="Financial summary">
					<LedgerRows rows={ledger} />
				</Panel>

				<Panel subtitle="Latest operator and system actions." title="Audit trail">
					<AuditRows rows={audit} />
				</Panel>
			</div></section>
		</div>
	);
}
