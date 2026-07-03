import { PremiumDashboard } from "./components/premium-dashboard";
import { useHomePage } from "./hooks/use-home-page";

export function HomePage() {
	const {
		drawsById,
		nextDraw,
		openDraws,
		pendingBets,
		allBets,
		recentResults,
		thaiStockLive,
		thaiStockLiveQuery,
		wonBetCount,
	} = useHomePage();

	return (
		<PremiumDashboard
			drawsById={drawsById}
			nextDraw={nextDraw}
			openDraws={openDraws}
			pendingBets={pendingBets}
			recentBets={allBets}
			recentResults={recentResults}
			thaiStockLive={thaiStockLive}
			thaiStockLiveRefreshing={thaiStockLiveQuery.isFetching}
			thaiStockLiveUpdatedAt={thaiStockLiveQuery.dataUpdatedAt}
			wonBetCount={wonBetCount}
		/>
	);
}
