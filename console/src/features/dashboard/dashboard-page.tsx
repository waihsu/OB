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
import { useAdminI18n } from "@/app/admin-i18n";
import { FinanceTrendChart } from "./components/finance-trend-chart";
import { FinancialHealth } from "./components/financial-health";
import { useDashboardData } from "./hooks/use-dashboard-data";
import { formatAmount } from "./utils/dashboard-formatters";

export function DashboardPage() {
	const { t } = useAdminI18n();
	const {
		alertCount,
		audit,
		awaitingSettlement,
		bets,
		draws,
		financialIssues,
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
		<div className="min-w-0 space-y-6">
			<SummaryStrip alertCount={alertCount} />

			{hasLoadError ? (
				<ErrorState message={t("Admin data could not be loaded. Sign in with an active admin profile and check the server.")} />
			) : (
				<section className="space-y-3">
					<div><div className="ops-eyebrow">{t("Action queue")}</div><h2 className="ops-title mt-1">{t("Operations requiring review")}</h2></div>
					<OperationalAlerts bets={bets} draws={draws} financialIssues={financialIssues} walletRequests={walletRequests} />
				</section>
			)}

			<section aria-labelledby="overview-metrics-title" className="space-y-3">
				<div className="flex items-end justify-between gap-3">
					<div>
						<div className="ops-eyebrow">{t("Overview")}</div>
						<h2 className="ops-title mt-1" id="overview-metrics-title">{t("Today at a glance")}</h2>
					</div>
					{hasActionRequired ? (
						<div className="hidden rounded-lg border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-xs font-medium text-amber-100 sm:block">
							{t("Action needed")}
						</div>
					) : null}
				</div>
				<div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
					<MetricCard
						detail={t("Bettable now")}
						href="/draws"
						icon={Clock3}
						label={t("Open draws")}
						tone={openDraws.length > 0 ? "success" : "neutral"}
						value={String(openDraws.length)}
					/>
					<MetricCard
						detail={t("Awaiting result")}
						href="/bets"
						icon={Ticket}
						label={t("Pending bets")}
						tone={pendingBets.length > 0 ? "warning" : "neutral"}
						value={String(pendingBets.length)}
					/>
					<MetricCard
						detail={t("Resulted draws")}
						href="/draws"
						icon={Clock3}
						label={t("Awaiting settlement")}
						tone={awaitingSettlement.length > 0 ? "warning" : "neutral"}
						value={String(awaitingSettlement.length)}
					/>
					<MetricCard
						detail={t("Open stake value")}
						href="/bets"
						icon={Banknote}
						label={t("Exposure")}
						tone={pendingExposure > 0 ? "warning" : "neutral"}
						value={formatAmount(pendingExposure)}
					/>
					<MetricCard
						detail={t("Deposits/withdrawals")}
						href="/wallets"
						icon={WalletCards}
						label={t("Pending wallets")}
						tone={walletRequests.length > 0 ? "warning" : "neutral"}
						value={String(walletRequests.length)}
					/>
					<MetricCard
						detail={t("Latest ledger page")}
						href="/ledger"
						icon={WalletCards}
						label={t("Ledger delta")}
						tone="neutral"
						value={formatAmount(ledgerTotal)}
					/>
					<MetricCard
						detail={t("Recent audit logs")}
						href="/audit"
						icon={ReceiptText}
						label={t("Audit events")}
						value={String(audit.length)}
					/>
					<MetricCard
						detail={t("At or above 100,000")}
						href="/risk"
						icon={AlertTriangle}
						label={t("High value")}
						tone={highValuePendingBets.length > 0 ? "danger" : "neutral"}
						value={String(highValuePendingBets.length)}
					/>
				</div>
			</section>

			<FinancialHealth />
			<FinanceTrendChart />

			<section className="space-y-3">
				<div><div className="ops-eyebrow">{t("Live operations")}</div><h2 className="ops-title mt-1">{t("Draws and bet activity")}</h2></div>
				<div className="grid min-w-0 gap-4 xl:grid-cols-2">
					<Panel title={t("Operations overview")}><DrawRows rows={draws} /></Panel>
					<Panel subtitle={t("Latest bet stream by number and exposure.")} title={t("Realtime activity")}><BetRows rows={bets} /></Panel>
				</div>
			</section>

			<section className="space-y-3"><div><div className="ops-eyebrow">{t("Traceability")}</div><h2 className="ops-title mt-1">{t("Financial and audit detail")}</h2></div><div className="grid min-w-0 gap-4 xl:grid-cols-2">
				<Panel subtitle={t("Most recent wallet and bet ledger movements.")} title={t("Financial summary")}>
					<LedgerRows rows={ledger} />
				</Panel>

				<Panel subtitle={t("Latest operator and system actions.")} title={t("Audit trail")}>
					<AuditRows rows={audit} />
				</Panel>
			</div></section>
		</div>
	);
}
