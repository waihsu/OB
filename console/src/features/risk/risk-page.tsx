import {
	AlertTriangle,
	RefreshCcw,
	ShieldAlert,
	Ticket,
	UserRound,
	WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HighValueBets } from "./components/high-value-bets";
import { LargeWithdrawals } from "./components/large-withdrawals";
import { MetricCard } from "./components/metric-card";
import { Panel } from "./components/panel";
import { RepeatedValues } from "./components/repeated-values";
import { SummaryStrip } from "./components/summary-strip";
import { useRiskPage } from "./hooks/use-risk-page";
import {
	HIGH_VALUE_BET_THRESHOLD,
	LARGE_WITHDRAWAL_THRESHOLD,
} from "./types";
import { formatAmount, getErrorMessage } from "./utils/risk-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function RiskPage() {
	const { t } = useAdminI18n();
	const {
		betsQuery,
		highValueBets,
		largeWithdrawals,
		repeatedReferences,
		repeatedUsers,
		refreshRisk,
		riskCount,
		walletRequestsQuery,
	} = useRiskPage();

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex items-start gap-3">
						<div className="flex size-10 items-center justify-center rounded-sm border border-border bg-secondary text-muted-foreground">
							<ShieldAlert className="size-5" />
						</div>
						<div>
							<div className="ops-eyebrow">{t("Risk operations")}</div>
							<h2 className="ops-title-sm mt-1 font-semibold">{t("Monitoring center")}</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								{t("Prioritize unusual pending bets and wallet request patterns.")}
							</p>
						</div>
					</div>
					<Button
						onClick={() => void refreshRisk()}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>{t("Refresh")}</span>
					</Button>
				</div>
				<SummaryStrip
					riskCount={riskCount}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-4">
					<MetricCard
						detail={`>= ${formatAmount(HIGH_VALUE_BET_THRESHOLD)}`}
						icon={Ticket}
						label={t("High-value bets")}
						tone={highValueBets.length > 0 ? "warning" : "neutral"}
						value={String(highValueBets.length)}
					/>
					<MetricCard
						detail={`>= ${formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}`}
						icon={WalletCards}
						label={t("Large withdrawals")}
						tone={largeWithdrawals.length > 0 ? "danger" : "neutral"}
						value={String(largeWithdrawals.length)}
					/>
					<MetricCard
						detail={t("Duplicate pending refs")}
						icon={AlertTriangle}
						label={t("Repeated refs")}
						tone={repeatedReferences.length > 0 ? "warning" : "neutral"}
						value={String(repeatedReferences.length)}
					/>
					<MetricCard
						detail={t("Users with multiple pending requests")}
						icon={UserRound}
						label={t("Repeated users")}
						tone={repeatedUsers.length > 0 ? "warning" : "neutral"}
						value={String(repeatedUsers.length)}
					/>
				</div>
			</section>

			{betsQuery.isError || walletRequestsQuery.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{betsQuery.isError
						? getErrorMessage(betsQuery.error)
						: getErrorMessage(walletRequestsQuery.error)}
				</div>
			) : null}

			<div className="grid gap-4 xl:grid-cols-2">
				<Panel
					description={t("Pending bets at or above {{amount}}.", { amount: formatAmount(HIGH_VALUE_BET_THRESHOLD) })}
					title={t("High-value pending bets")}
				>
					<HighValueBets rows={highValueBets} />
				</Panel>
				<Panel
					description={t("Pending withdrawals at or above {{amount}}.", { amount: formatAmount(LARGE_WITHDRAWAL_THRESHOLD) })}
					title={t("Large pending withdrawals")}
				>
					<LargeWithdrawals rows={largeWithdrawals} />
				</Panel>
				<Panel
					description={t("Same transaction last 6 appears more than once in pending wallet requests.")}
					title={t("Repeated payment last 6")}
				>
					<RepeatedValues
						empty={t("No repeated pending payment last 6 values found.")}
						rows={repeatedReferences}
						title={t("Same transaction last 6 appears in pending wallet requests.")}
						to="reference"
					/>
				</Panel>
				<Panel
					description={t("Same user has multiple pending deposit or withdrawal requests.")}
					title={t("Repeated pending request users")}
				>
					<RepeatedValues
						empty={t("No repeated pending request users found.")}
						rows={repeatedUsers}
						title={t("Same user has multiple pending wallet requests.")}
						to="user"
					/>
				</Panel>
			</div>
		</div>
	);
}
