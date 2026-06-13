import { BetHistory } from "./components/bet-history";
import { BetsHeader } from "./components/bets-header";
import { LedgerList } from "./components/ledger-list";
import { useBetsPage } from "./hooks/use-bets-page";

export function BetsPage() {
	const {
		betRows,
		bets,
		cancelBet,
		drawsById,
		ledger,
		ledgerRows,
		pendingCount,
		refresh,
		setStatus,
		status,
		totalStake,
		wonCount,
	} = useBetsPage();

	return (
		<div className="space-y-5">
			<BetsHeader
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
				isCanceling={cancelBet.isPending}
				isError={bets.isError}
				isLoading={bets.isPending}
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
