import { Download, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { LedgerFiltersForm } from "./components/ledger-filters-form";
import { LedgerTable } from "./components/ledger-table";
import { SummaryStrip } from "./components/summary-strip";
import { useLedgerPage } from "./hooks/use-ledger-page";
import { exportLedgerRows } from "./utils/ledger-export";
import { getErrorMessage } from "./utils/ledger-formatters";
import { operationsApi } from "@/entities/operations/api";
import { fetchAllPages } from "@/shared/export/fetch-all-pages";

export function LedgerPage() {
	const {
		filters,
		hasNext,
		ledger,
		page,
		refreshLedger,
		rows,
		setPage,
		totals,
		updateFilters,
	} = useLedgerPage();

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Financial integrity</div>
						<h2 className="ops-title mt-1 font-semibold">Ledger</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Review wallet movements across bets, settlements, adjustments,
							and requests.
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button
							onClick={() => void refreshLedger()}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
						<Button
							disabled={rows.length === 0}
							onClick={() => void fetchAllPages((offset) => operationsApi.listLedger({ ...filters, limit: 100, offset })).then(exportLedgerRows)}
							type="button"
							variant="outline"
						>
							<Download className="size-4" />
							<span>Export CSV</span>
						</Button>
					</div>
				</div>
				<SummaryStrip
					credits={totals.credits}
					debits={totals.debits}
					rows={totals.rows}
				/>
			</section>

			<LedgerFiltersForm filters={filters} onChange={updateFilters} />

			{ledger.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(ledger.error)}
				</div>
			) : null}

			<LedgerTable isLoading={ledger.isPending} rows={rows} />
			<PaginationControls
				hasNext={hasNext}
				isLoading={ledger.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
