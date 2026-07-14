import {
	Banknote,
	Clock3,
	Download,
	RefreshCcw,
	Ticket,
	WalletCards,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type { BetFilters } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getPageRows, hasNextPage } from "@/shared/pagination";
import { BetEntryForm } from "./components/bet-entry-form";
import { BetFiltersForm } from "./components/bet-filters-form";
import { BetsSummaryStrip, MetricCard } from "./components/bets-summary";
import { BetsTable } from "./components/bets-table";
import { SavedViewsPanel } from "./components/saved-views-panel";
import { useBetActions } from "./hooks/use-bet-actions";
import { useBetFilters } from "./hooks/use-bet-filters";
import { useSavedBetViews } from "./hooks/use-saved-bet-views";
import { exportBetsCsv } from "./utils/bet-export";
import { formatAmount, getErrorMessage } from "./utils/bet-formatters";
import { fetchAllPages } from "@/shared/export/fetch-all-pages";
import { displayDrawStatus, isBettableDraw } from "./utils/draw-state";

export function BetsPage({
	initialFilters = {},
}: {
	initialFilters?: BetFilters;
}) {
	const { canOperate, refreshBetData } = useBetActions();
	const { filters, page, pagedFilters, setPage, updateFilters } =
		useBetFilters(initialFilters);
	const {
		applySavedView,
		deleteSavedView,
		saveCurrentFilters,
		savedViewName,
		savedViews,
		selectedSavedView,
		setSavedViewName,
	} = useSavedBetViews({ filters, onApply: updateFilters });
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws({ limit: 100 }),
		queryKey: queryKeys.draws({ limit: 100 }),
	});
	const bets = useQuery({
		queryFn: () => operationsApi.listBets(pagedFilters),
		queryKey: queryKeys.bets(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(bets.data), [bets.data]);
	const hasNext = hasNextPage(bets.data);
	const openDraws = useMemo(
		() => (draws.data ?? []).filter((draw) => isBettableDraw(draw)),
		[draws.data],
	);
	const drawsById = useMemo(
		() => new Map((draws.data ?? []).map((draw) => [draw.id, draw])),
		[draws.data],
	);
	const pendingCount = rows.filter((bet) => bet.status === "pending").length;
	const awaitingSettlementCount = rows.filter(
		(bet) =>
			bet.status === "pending" &&
			displayDrawStatus(drawsById.get(bet.drawId)) === "resulted",
	).length;
	const totalAmount = rows.reduce((total, bet) => total + bet.amount, 0);
	const totalPayout = rows.reduce((total, bet) => total + bet.payout, 0);

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div className="min-w-0">
						<div className="flex items-center gap-2">
							<Ticket className="size-4 text-sky-200" />
							<h2 className="ops-title">Bet operations</h2>
						</div>
						<p className="mt-1 text-sm text-muted-foreground">
							Place entries, monitor pending exposure, and review recent positions.
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button onClick={() => void refreshBetData()} type="button" variant="outline">
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
						<Button
							disabled={rows.length === 0}
							onClick={() => void Promise.all([fetchAllPages((offset) => operationsApi.listBets({ ...filters, limit: 100, offset })), fetchAllPages((offset) => operationsApi.listDraws({ limit: 100, offset }))]).then(([allBets, allDraws]) => exportBetsCsv(allBets, new Map(allDraws.map((draw) => [draw.id, draw]))))}
							type="button"
							variant="outline"
						>
							<Download className="size-4" />
							<span>Export CSV</span>
						</Button>
					</div>
				</div>
				<BetsSummaryStrip
					awaitingSettlementCount={awaitingSettlementCount}
					openDraws={openDraws.length}
					pendingCount={pendingCount}
					totalAmount={totalAmount}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-5">
					<MetricCard
						detail="Bettable now"
						icon={Clock3}
						label="Open draws"
						tone={openDraws.length > 0 ? "success" : "neutral"}
						value={String(openDraws.length)}
					/>
					<MetricCard
						detail="Current page"
						icon={Ticket}
						label="Pending bets"
						tone={pendingCount > 0 ? "warning" : "neutral"}
						value={String(pendingCount)}
					/>
					<MetricCard
						detail="Resulted draw state"
						icon={RefreshCcw}
						label="Awaiting settle"
						tone={awaitingSettlementCount > 0 ? "warning" : "neutral"}
						value={String(awaitingSettlementCount)}
					/>
					<MetricCard
						detail="Filtered visible rows"
						icon={Banknote}
						label="Listed stake"
						tone={totalAmount > 0 ? "warning" : "neutral"}
						value={formatAmount(totalAmount)}
					/>
					<MetricCard
						detail="Potential payout"
						icon={WalletCards}
						label="Listed payout"
						tone={totalPayout > 0 ? "danger" : "neutral"}
						value={formatAmount(totalPayout)}
					/>
				</div>
			</section>

			<BetEntryForm canOperate={canOperate} openDraws={openDraws} />

			<SavedViewsPanel
				onApply={applySavedView}
				onDelete={deleteSavedView}
				onSave={saveCurrentFilters}
				savedViewName={savedViewName}
				savedViews={savedViews}
				selectedSavedView={selectedSavedView}
				setSavedViewName={setSavedViewName}
			/>

			<BetFiltersForm filters={filters} onChange={updateFilters} />

			{bets.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(bets.error)}
				</div>
			) : null}

			<BetsTable
				bets={rows}
				canOperate={canOperate}
				drawsById={drawsById}
				isLoading={bets.isPending}
			/>
			<PaginationControls
				hasNext={hasNext}
				isLoading={bets.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
