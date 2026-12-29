import { PremiumDashboard } from "./components/premium-dashboard";
import { useHomePage } from "./hooks/use-home-page";

export function HomePage() {
	const {
		drawsById,
		dashboardQuery,
		nextDraw,
		openDraws,
		pendingBets,
		recentResults,
		summary,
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
			recentResults={recentResults}
			summary={summary}
			thaiStockLive={thaiStockLive}
			thaiStockLiveRefreshing={thaiStockLiveQuery.isFetching}
			thaiStockLiveUpdatedAt={thaiStockLiveQuery.dataUpdatedAt}
			thaiStockLiveError={thaiStockLiveQuery.isError}
			wonBetCount={wonBetCount}
		/>
	);
}
