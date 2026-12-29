import { CheckCircle2, ShieldAlert } from "lucide-react";
import {
	HIGH_VALUE_BET_THRESHOLD,
	LARGE_WITHDRAWAL_THRESHOLD,
} from "../types";
import { formatAmount } from "../utils/risk-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function SummaryStrip({
	riskCount,
}: {
	riskCount: number;
}) {
	const { t } = useAdminI18n();
	const clear = riskCount === 0;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-lg border border-border bg-card p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">{t("Risk monitor")}</div>
						<div className="mt-2 text-2xl font-semibold leading-tight tracking-normal sm:text-3xl">
							{clear
								? t("All clear")
								: t("{{count}} risk signals", { count: riskCount })}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							{t("Watch high-value bets, large withdrawals, duplicate transaction references, and repeated pending request patterns.")}
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-2 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Bet threshold")}</div>
							<div className="ops-value mt-1">
								{formatAmount(HIGH_VALUE_BET_THRESHOLD)}
							</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">
								{t("Withdrawal threshold")}
							</div>
							<div className="ops-value mt-1">
								{formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}
							</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					clear
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-amber-300/25 bg-amber-300/10"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{clear ? (
							<CheckCircle2 className="size-5 text-emerald-200" />
						) : (
							<ShieldAlert className="size-5 text-amber-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{t(clear ? "No operator risk queue" : "Operator review required")}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{clear
								? t("Keep monitoring as new bets and wallet requests arrive.")
								: t("Review the flagged bets and wallet requests below before approval.")}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
