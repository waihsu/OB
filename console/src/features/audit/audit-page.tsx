import { Braces, Download, RefreshCcw, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { AuditFiltersForm } from "./components/audit-filters-form";
import { AuditMetricCard } from "./components/audit-metric-card";
import { AuditTable } from "./components/audit-table";
import { SummaryStrip } from "./components/summary-strip";
import { useAuditPage } from "./hooks/use-audit-page";
import { exportAuditRows } from "./utils/audit-export";
import { getErrorMessage } from "./utils/audit-formatters";

export function AuditPage() {
	const {
		audit,
		filters,
		hasNext,
		page,
		refreshAudit,
		rows,
		setPage,
		summary,
		updateFilters,
	} = useAuditPage();

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex items-start gap-3">
						<div className="flex size-10 items-center justify-center rounded-sm border border-white/10 bg-white/7 text-sky-200">
							<ShieldCheck className="size-5" />
						</div>
						<div>
							<div className="ops-eyebrow">Integrity</div>
							<h2 className="ops-title mt-1 font-semibold">Audit trail</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								Trace admin actions, entities, client details, and metadata.
							</p>
						</div>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button
							onClick={() => void refreshAudit()}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
						<Button
							disabled={rows.length === 0}
							onClick={() => exportAuditRows(rows)}
							type="button"
							variant="outline"
						>
							<Download className="size-4" />
							<span>Export CSV</span>
						</Button>
					</div>
				</div>
				<SummaryStrip
					actors={summary.actors}
					entities={summary.entities}
					rows={summary.rows}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-3">
					<AuditMetricCard
						detail="Current page"
						icon={ShieldCheck}
						label="Events"
						value={String(summary.rows)}
					/>
					<AuditMetricCard
						detail="Human actors"
						icon={UserRound}
						label="Actors"
						tone={summary.actors > 0 ? "success" : "neutral"}
						value={String(summary.actors)}
					/>
					<AuditMetricCard
						detail="Distinct targets"
						icon={Braces}
						label="Entity types"
						tone="warning"
						value={String(summary.entities)}
					/>
				</div>
			</section>

			<AuditFiltersForm filters={filters} onChange={updateFilters} />

			{audit.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(audit.error)}
				</div>
			) : null}

			<AuditTable isLoading={audit.isPending} rows={rows} />
			<PaginationControls
				hasNext={hasNext}
				isLoading={audit.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
