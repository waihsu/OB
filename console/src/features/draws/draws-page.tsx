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

export function DrawsPage() {
	const {
		canOperate,
		closedCount,
		draws,
		hasNext,
		openCount,
		page,
		refreshDraws,
		resultedCount,
		rows,
		setPage,
		settledCount,
		statusFilter,
		updateStatusFilter,
	} = useDrawsPage();

	return (
		<div className="space-y-4">
			<ThaiStockPanel canOperate={canOperate} />

			<section className="ops-card">
				<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Draw operations</div>
						<h2 className="ops-title-sm mt-1">Draw management</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Create, close, result, and settle draws with a clear lifecycle.
						</p>
					</div>
					<Button onClick={() => void refreshDraws()} type="button" variant="outline">
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
				<div className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-5">
					<MetricCard icon={Clock3} label="Open" value={String(openCount)} />
					<MetricCard label="Needs result" value={String(closedCount)} />
					<MetricCard label="Ready to settle" value={String(resultedCount)} />
					<MetricCard label="Settled" value={String(settledCount)} />
					<MetricCard label="Visible" value={String(rows.length)} />
				</div>
				<div className="flex flex-wrap gap-2 border-t border-white/10 px-3 py-3">
					{statusFilters.map((filter) => (
						<button
							className={[
								"h-8 rounded-sm border px-3 text-sm font-semibold transition",
								statusFilter === filter.value
									? "border-primary/70 bg-primary text-primary-foreground"
									: "border-white/10 bg-white/6 text-muted-foreground hover:bg-white/10 hover:text-foreground",
							].join(" ")}
							key={filter.value}
							onClick={() => updateStatusFilter(filter.value)}
							type="button"
						>
							{filter.label}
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
