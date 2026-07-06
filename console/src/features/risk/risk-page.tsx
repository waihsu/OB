import {
	AlertTriangle,
	RefreshCcw,
	ShieldAlert,
	Ticket,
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

export function RiskPage() {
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
						<div className="flex size-10 items-center justify-center rounded-sm border border-white/10 bg-white/7 text-sky-200">
							<ShieldAlert className="size-5" />
						</div>
						<div>
							<div className="ops-eyebrow">Risk operations</div>
							<h2 className="ops-title mt-1 font-semibold">Monitoring center</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								Prioritize unusual pending bets and wallet request patterns.
							</p>
						</div>
					</div>
					<Button
						onClick={() => void refreshRisk()}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
				<SummaryStrip
					largeWithdrawals={largeWithdrawals.length}
					riskCount={riskCount}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-4">
					<MetricCard
						detail="Total active signals"
						icon={ShieldAlert}
						label="Risk signals"
						tone={riskCount > 0 ? "warning" : "success"}
						value={String(riskCount)}
					/>
					<MetricCard
						detail={`>= ${formatAmount(HIGH_VALUE_BET_THRESHOLD)}`}
						icon={Ticket}
						label="High-value bets"
						tone={highValueBets.length > 0 ? "warning" : "neutral"}
						value={String(highValueBets.length)}
					/>
					<MetricCard
						detail={`>= ${formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}`}
						icon={WalletCards}
						label="Large withdrawals"
						tone={largeWithdrawals.length > 0 ? "danger" : "neutral"}
						value={String(largeWithdrawals.length)}
					/>
					<MetricCard
						detail="Duplicate pending refs"
						icon={AlertTriangle}
						label="Repeated refs"
						tone={repeatedReferences.length > 0 ? "warning" : "neutral"}
						value={String(repeatedReferences.length)}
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
					description={`Pending bets at or above ${formatAmount(HIGH_VALUE_BET_THRESHOLD)}.`}
					title="High-value pending bets"
				>
					<HighValueBets rows={highValueBets} />
				</Panel>
				<Panel
					description={`Pending withdrawals at or above ${formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}.`}
					title="Large pending withdrawals"
				>
					<LargeWithdrawals rows={largeWithdrawals} />
				</Panel>
				<Panel
					description="Same transaction last 6 appears more than once in pending wallet requests."
					title="Repeated payment last 6"
				>
					<RepeatedValues
						empty="No repeated pending payment last 6 values found."
						rows={repeatedReferences}
						title="Same transaction last 6 appears in pending wallet requests."
						to="reference"
					/>
				</Panel>
				<Panel
					description="Same user has multiple pending deposit or withdrawal requests."
					title="Repeated pending request users"
				>
					<RepeatedValues
						empty="No repeated pending request users found."
						rows={repeatedUsers}
						title="Same user has multiple pending wallet requests."
						to="user"
					/>
				</Panel>
			</div>
		</div>
	);
}
