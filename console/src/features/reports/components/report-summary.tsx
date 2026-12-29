import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { DailyReport } from "@/entities/operations/types";
import { formatAmount } from "../utils/report-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function ReportSummary({
	ggrPositive,
	report,
}: {
	ggrPositive: boolean;
	report: DailyReport;
}) {
	const { t } = useAdminI18n();
	const pendingQueue =
		report.operations.pendingDeposits + report.operations.pendingWithdrawals;
	const healthLabel =
		pendingQueue > 0
			? t(pendingQueue === 1 ? "1 wallet request waiting" : "{{count}} wallet requests waiting", { count: pendingQueue })
			: t("Wallet queue clear");

	return (
		<div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-lg border border-border bg-card p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">{t("Business day result")}</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(report.operations.grossGamingResult)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							{t("Stake, payout, cash movement, and operational queues for the selected day.")}
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Stake")}</div>
							<div className="ops-value mt-1">
								{formatAmount(report.bets.totalStake)}
							</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Payout")}</div>
							<div className="ops-value mt-1">
								{formatAmount(report.bets.totalPayout)}
							</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Users")}</div>
							<div className="ops-value mt-1">{report.bets.uniqueUsers}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					ggrPositive
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-rose-300/20 bg-rose-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{ggrPositive ? (
							<ArrowUpRight className="size-5 text-emerald-200" />
						) : (
							<ArrowDownRight className="size-5 text-rose-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{t(ggrPositive ? "Positive game result" : "Negative game result")}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{healthLabel}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
