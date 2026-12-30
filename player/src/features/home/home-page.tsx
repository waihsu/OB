import { PremiumDashboard } from "./components/premium-dashboard";
import { useHomePage } from "./hooks/use-home-page";

export function HomePage() {
	const {
		drawsById,
		dashboardQuery,
		nextDraw,
		openDraws,
		pendingBets,
		fallbackBetsAvailable,
		fallbackDrawsFailed,
		fallbackIsLoading,
		retryHomeQueries,
		recentResults,
		summary,
		thaiStockLive,
		thaiStockLiveQuery,
		wonBetCount,
	} = useHomePage();

	return (
		<PremiumDashboard
			drawsById={drawsById}
			isError={dashboardQuery.isError && fallbackDrawsFailed && !dashboardQuery.data}
			isLoading={dashboardQuery.isPending || fallbackIsLoading}
			isPartialData={dashboardQuery.isError && !fallbackIsLoading && !fallbackDrawsFailed}
			nextDraw={nextDraw}
			onRetry={retryHomeQueries}
			openDraws={openDraws}
			pendingBetsAvailable={fallbackBetsAvailable}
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
