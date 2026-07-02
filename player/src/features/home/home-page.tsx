import { PremiumDashboard } from "./components/premium-dashboard";
import { useHomePage } from "./hooks/use-home-page";

export function HomePage() {
	const {
		dashboardQuery,
		drawsById,
		nextDraw,
		openDraws,
		pendingBets,
		player,
		allBets,
		recentResults,
		wonBetCount,
	} = useHomePage();

	return (
		<PremiumDashboard
			drawsById={drawsById}
			nextDraw={nextDraw}
			openDraws={openDraws}
			pendingBets={pendingBets}
			player={player}
			recentBets={allBets}
			recentResults={recentResults}
			thaiStockLive={dashboardQuery.data?.thaiStockLive}
			wonBetCount={wonBetCount}
		/>
	);
}
