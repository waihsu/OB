import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Landmark, Scale, ShieldCheck, WalletCards } from "lucide-react";
import { operationsApi } from "@/entities/operations/api";
import { formatDateInput, getDayRange } from "@/features/reports/utils/report-formatters";
import { formatAmount } from "../utils/dashboard-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

const cards = [
	{ key: "actualCash", label: "Actual cash", detail: "Treasury accounts", icon: Landmark },
	{ key: "walletLiability", label: "Player liability", detail: "Wallet balances owed", icon: WalletCards },
	{ key: "safeBuffer", label: "Safe buffer", detail: "After known obligations", icon: ShieldCheck },
	{ key: "pendingMaxPayout", label: "Max pending payout", detail: "If all open bets win", icon: AlertTriangle },
	{ key: "reconciliation", label: "Reconciliation gap", detail: "Latest statement check", icon: Scale },
] as const;

export function FinancialHealth() {
	const { t } = useAdminI18n();
	const date = formatDateInput(new Date());
	const report = useQuery({
		queryKey: ["dashboard-finance", date],
		queryFn: () => operationsApi.getDailyReport(getDayRange(date)),
	});

	if (report.isPending) {
		return (
			<section aria-label="Financial health loading" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
				{cards.map((card) => (
					<div className="ops-card h-28 animate-pulse" key={card.key} />
				))}
			</section>
		);
	}
	if (report.isError || !report.data) return null;

	const values = {
		actualCash: report.data.treasury.actualCash,
		walletLiability: report.data.accounting.walletLiability,
		safeBuffer: report.data.operations.safeBuffer,
		pendingMaxPayout: report.data.operations.pendingMaxPayout,
		reconciliation: report.data.treasury.latestReconciliationDiscrepancy ?? 0,
	};
	const needsReview = values.safeBuffer < 0 || values.reconciliation !== 0;

	return (
		<section aria-labelledby="financial-health-title" className="space-y-3">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<div className="ops-eyebrow">Financial health</div>
				<h2 className="ops-title mt-1" id="financial-health-title">{t("Cash, liability, and risk")}</h2>
				</div>
				<div className={`inline-flex min-h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium ${needsReview ? "border-rose-300/20 bg-rose-300/[0.06] text-rose-100" : "border-emerald-300/20 bg-emerald-300/[0.05] text-emerald-100"}`}>
					<span aria-hidden="true" className={`size-1.5 rounded-full ${needsReview ? "bg-rose-300" : "bg-emerald-300"}`} />
					{t(needsReview ? "Financial review needed" : "Liquidity buffer positive")}
				</div>
			</div>
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
				{cards.map((card) => {
					const value = values[card.key];
					const Icon = card.icon;
					const danger = (card.key === "safeBuffer" && value < 0) || (card.key === "reconciliation" && value !== 0);
					return (
						<div className={`ops-card min-w-0 p-4 ${danger ? "border-rose-300/25" : ""}`} key={card.key}>
							<div className="flex items-center justify-between gap-2">
								<div className="truncate text-sm text-muted-foreground">{t(card.label)}</div>
								<Icon aria-hidden="true" className={`size-[17px] shrink-0 ${danger ? "text-rose-300" : "text-muted-foreground"}`} strokeWidth={1.8} />
							</div>
							<div className={`ops-value mt-3 text-2xl ${danger ? "text-rose-100" : "text-foreground"}`}>{formatAmount(value)}</div>
							<div className="mt-1 text-xs text-muted-foreground">{t(card.detail)}</div>
						</div>
					);
				})}
			</div>
		</section>
	);
}
