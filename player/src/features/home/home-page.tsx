import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThaiStockLivePanel } from "@/features/draws/thai-stock-live-panel";
import { BalanceHero } from "./components/balance-hero";
import { DrawSpotlight } from "./components/draw-spotlight";
import { HomeSidePanels } from "./components/home-side-panels";
import { useHomePage } from "./hooks/use-home-page";

export function HomePage() {
	const {
		dashboardQuery,
		drawsById,
		latestVisibleDraw,
		nextDraw,
		openDraws,
		pendingBets,
		player,
		recentResults,
		wonBetCount,
	} = useHomePage();

	return (
		<div className="space-y-4 sm:space-y-5 xl:space-y-6">
			<section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start xl:gap-5">
				<div className="min-w-0 space-y-4 xl:space-y-5">
					<BalanceHero
						openDrawCount={openDraws.length}
						pendingBetCount={pendingBets.length}
						walletBalance={player?.walletBalance}
						wonBetCount={wonBetCount}
					/>

					<ThaiStockLivePanel initialData={dashboardQuery.data?.thaiStockLive} />

					<div className="grid gap-3 sm:grid-cols-2">
						<Button asChild className="h-12 justify-between" variant="outline">
							<Link to="/draws">
								<span className="inline-flex items-center gap-2">
									<Trophy className="size-4" />
									Results
								</span>
								<ArrowRight className="size-4" />
							</Link>
						</Button>
						<Button asChild className="h-12 justify-between" variant="outline">
							<Link to="/bets">
								<span className="inline-flex items-center gap-2">
									<Sparkles className="size-4" />
									My tickets
								</span>
								<ArrowRight className="size-4" />
							</Link>
						</Button>
					</div>
				</div>

				<aside className="space-y-4 xl:space-y-5">
					<DrawSpotlight draw={nextDraw} latestDraw={latestVisibleDraw} />
					<HomeSidePanels
						drawsById={drawsById}
						pendingBets={pendingBets}
						recentResults={recentResults}
					/>
				</aside>
			</section>
		</div>
	);
}
