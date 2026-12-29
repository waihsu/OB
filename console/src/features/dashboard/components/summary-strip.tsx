import { AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useAdminI18n } from "@/app/admin-i18n";

export function SummaryStrip({ alertCount }: { alertCount: number | null }) {
	const { t } = useAdminI18n();
	const checking = alertCount === null;
	const calm = alertCount === 0;
	const Icon = checking ? AlertTriangle : calm ? CheckCircle2 : AlertTriangle;

	return (
		<section
			aria-label="Operational status"
			className={`flex flex-col gap-4 rounded-xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
				checking
					? "border-border bg-card"
					: calm
						? "border-emerald-300/15 bg-emerald-300/[0.045]"
						: "border-amber-300/20 bg-amber-300/[0.055]"
			}`}
		>
			<div className="flex min-w-0 items-start gap-3">
				<div
					className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border ${
						checking
							? "border-border bg-secondary text-muted-foreground"
							: calm
								? "border-emerald-300/20 bg-emerald-300/10 text-emerald-200"
								: "border-amber-300/25 bg-amber-300/10 text-amber-200"
					}`}
				>
					<Icon aria-hidden="true" className="size-5" />
				</div>
				<div className="min-w-0">
					<div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
						{t("Live operations")}
					</div>
					<h2 className="mt-1 text-base font-semibold tracking-[-0.01em]">
						{checking
							? t("Checking operating position")
							: calm
								? t("No operational items need review")
								: t(alertCount === 1 ? "{{count}} item needs review" : "{{count}} items need review", { count: alertCount })}
					</h2>
					<p className="mt-1 max-w-2xl text-sm text-muted-foreground">
						{checking
							? t("Financial and operational checks are loading.")
							: calm
								? t("Wallet requests, draw results, settlement, cash buffer, and reconciliation look clear.")
								: t("Check the action queue and daily report before approving or settling transactions.")}
					</p>
				</div>
			</div>
			<Link
				className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-border bg-card px-3 text-sm font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:self-auto"
				to="/reports"
			>
				{t("View daily report")}
				<ArrowRight aria-hidden="true" className="size-4" />
			</Link>
		</section>
	);
}
