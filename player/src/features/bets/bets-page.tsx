import { BetHistory } from "./components/bet-history";
import { BetsHeader } from "./components/bets-header";
import { LedgerList } from "./components/ledger-list";
import { useBetsPage } from "./hooks/use-bets-page";

export function BetsPage() {
	const {
		betRows,
		bets,
		cancelBet,
		clearFilters,
		dateFrom,
		dateTo,
		drawsById,
		hasNextPage,
		ledger,
		ledgerRows,
		page,
		pageSize,
		pendingCount,
		refresh,
		setDateFrom,
		setDateTo,
		setPage,
		setStatus,
		status,
		totalStake,
		wonCount,
	} = useBetsPage();

	return (
		<div className="operations-page operations-page-bets space-y-3 sm:space-y-4">
			<BetsHeader
				dateFrom={dateFrom}
				dateTo={dateTo}
				onClearFilters={clearFilters}
				onDateFromChange={setDateFrom}
				onDateToChange={setDateTo}
				onRefresh={refresh}
				onStatusChange={setStatus}
				pendingCount={pendingCount}
				status={status}
				totalStake={totalStake}
				wonCount={wonCount}
			/>

			<BetHistory
				betRows={betRows}
				cancelBet={(betId) => cancelBet.mutate(betId)}
				drawsById={drawsById}
				error={bets.error}
				hasNextPage={hasNextPage}
				isCanceling={cancelBet.isPending}
				isError={bets.isError}
				isLoading={bets.isPending}
				onPageChange={setPage}
				page={page}
				pageSize={pageSize}
			/>

			<LedgerList
				error={ledger.error}
				isError={ledger.isError}
				isLoading={ledger.isPending}
				rows={ledgerRows}
			/>
		</div>
	);
}
