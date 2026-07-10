import { PremiumDashboard } from "./components/premium-dashboard";
import { useHomePage } from "./hooks/use-home-page";

export function HomePage() {
	const {
		drawsById,
		dashboardQuery,
		nextDraw,
		openDraws,
		pendingBets,
		todayBets,
		recentResults,
		thaiStockLive,
		thaiStockLiveQuery,
		wonBetCount,
	} = useHomePage();

	return (
		<PremiumDashboard
			drawsById={drawsById}
			isError={dashboardQuery.isError}
			isLoading={dashboardQuery.isPending}
			nextDraw={nextDraw}
			onRetry={() => void dashboardQuery.refetch()}
			openDraws={openDraws}
			pendingBets={pendingBets}
			recentBets={todayBets}
			recentResults={recentResults}
			thaiStockLive={thaiStockLive}
			thaiStockLiveRefreshing={thaiStockLiveQuery.isFetching}
			thaiStockLiveUpdatedAt={thaiStockLiveQuery.dataUpdatedAt}
			wonBetCount={wonBetCount}
		/>
	);
}
