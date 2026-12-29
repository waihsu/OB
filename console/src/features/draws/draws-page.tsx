import { Clock3, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { DrawCreateForm } from "./components/draw-create-form";
import { DrawList } from "./components/draw-list";
import { MetricCard } from "./components/metric-card";
import { ThaiStockPanel } from "./components/thai-stock-panel";
import { useDrawsPage } from "./hooks/use-draws-page";
import { statusFilters } from "./types";
import { getErrorMessage } from "./utils/draw-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function DrawsPage() {
	const { t } = useAdminI18n();
	const {
		canOperate,
		closedCount,
		draws,
		hasNext,
		openCount,
		page,
		refreshDraws,
		reviewCount,
		resultedCount,
		rows,
		setPage,
		settledCount,
		statusFilter,
		updateStatusFilter,
	} = useDrawsPage();

	return (
		<div className="space-y-6">
			<ThaiStockPanel canOperate={canOperate} />

			<section className="ops-card">
				<div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<h2 className="ops-title-sm mt-1">{t("Draw management")}</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("Create, close, result, and settle draws with a clear lifecycle.")}
						</p>
					</div>
					<Button onClick={() => void refreshDraws()} type="button" variant="outline">
						<RefreshCcw className="size-4" />
						<span>{t("Refresh")}</span>
					</Button>
				</div>
				<div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6">
					<MetricCard icon={Clock3} label={t("Open")} value={String(openCount)} />
					<MetricCard label={t("Needs result")} value={String(closedCount)} />
					<MetricCard label={t("Needs review")} value={String(reviewCount)} />
					<MetricCard label={t("Ready to settle")} value={String(resultedCount)} />
					<MetricCard label={t("Settled")} value={String(settledCount)} />
				</div>
				<div aria-label={t("Filter draws by status")} className="flex flex-wrap gap-2 border-t border-border px-4 py-4" role="group">
					{statusFilters.map((filter) => (
						<button
							className={[
								"min-h-9 rounded-lg border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								statusFilter === filter.value
									? "border-primary/40 bg-primary/12 text-emerald-100"
									: "border-border bg-secondary/55 text-muted-foreground hover:bg-secondary hover:text-foreground",
							].join(" ")}
							key={filter.value}
							aria-pressed={statusFilter === filter.value}
							onClick={() => updateStatusFilter(filter.value)}
							type="button"
						>
							{t(filter.label)}
						</button>
					))}
				</div>
			</section>

			<DrawCreateForm canOperate={canOperate} />

			{draws.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(draws.error)}
				</div>
			) : null}

			<DrawList canOperate={canOperate} draws={rows} isLoading={draws.isPending} />
			<PaginationControls
				hasNext={hasNext}
				isLoading={draws.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
