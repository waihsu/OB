import {
	AlertTriangle,
	Gauge,
	Loader2,
	RefreshCcw,
	ShieldCheck,
	Ticket,
	WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BetLimitForm } from "./components/bet-limit-form";
import { LimitMetric, SummaryStrip } from "./components/limit-metrics";
import { PerNumberLimitsPanel } from "./components/per-number-limits-panel";
import { useBetLimitsPage } from "./hooks/use-bet-limits-page";
import { formatAmount, formatDateTime, getErrorMessage } from "./utils/limit-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function BetLimitsPage() {
	const { t } = useAdminI18n();
	const { betLimit, canManage, gameType, refreshBetLimits, setGameType } =
		useBetLimitsPage();
	const gameLabel = gameType === "three_d" ? "3D" : "2D";

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<h2 className="ops-title mt-1 font-semibold">{t("{{game}} bet limits", { game: gameLabel })}</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("Control stake boundaries, number exposure, and payout defaults for new {{game}} bets.", { game: gameLabel })}
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<div className="inline-flex rounded-sm border border-white/10 bg-white/5 p-1">
							{(["two_d", "three_d"] as const).map((value) => (
								<button
									className={`rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors ${
										gameType === value
											? "bg-emerald-300/16 text-emerald-100"
											: "text-muted-foreground hover:bg-white/8 hover:text-foreground"
									}`}
									key={value}
									onClick={() => setGameType(value)}
									type="button"
								>
									{value === "three_d" ? "3D" : "2D"}
								</button>
							))}
						</div>
						<Button onClick={() => void refreshBetLimits()} type="button" variant="outline">
							<RefreshCcw className="size-4" />
							<span>{t("Refresh")}</span>
						</Button>
					</div>
				</div>

				{betLimit.data ? <SummaryStrip limit={betLimit.data} /> : null}
			</section>

			{betLimit.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(betLimit.error)}
				</div>
			) : null}

			{betLimit.isPending ? (
				<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("Loading bet limits")}</span>
				</div>
			) : null}

			{betLimit.data ? (
				<>
					<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
						<LimitMetric
							detail={t("Smallest accepted stake")}
							icon={Ticket}
							label={t("Minimum bet")}
							value={formatAmount(betLimit.data.minBet)}
						/>
						<LimitMetric
							detail={t("Largest single ticket")}
							icon={Gauge}
							label={t("Maximum bet")}
							tone="warning"
							value={formatAmount(betLimit.data.maxBet)}
						/>
						<LimitMetric
							detail={t("Pending stake per number")}
							icon={ShieldCheck}
							label={t("Per-number cap")}
							tone="success"
							value={formatAmount(betLimit.data.perNumberCap)}
						/>
						<LimitMetric
							detail={t("Default payout multiplier")}
							icon={WalletCards}
							label={t("Default odds")}
							tone="warning"
							value={`x${formatAmount(betLimit.data.defaultOdds)}`}
						/>
					</div>

					<div className="rounded-sm border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
						<div className="flex items-start gap-2">
							<AlertTriangle className="mt-0.5 size-4 shrink-0" />
							<div>
								{t("Last updated: {{date}}. Existing bets keep their original amount and odds.", { date: formatDateTime(betLimit.data.updatedAt) })}
							</div>
						</div>
					</div>

					<BetLimitForm
						canManage={canManage}
						gameType={gameType}
						initialValue={betLimit.data}
					/>
					<div className="mt-4">
					<PerNumberLimitsPanel canManage={canManage} gameType={gameType} globalLimit={betLimit.data} key={gameType} />
					</div>
				</>
			) : null}
		</div>
	);
}
