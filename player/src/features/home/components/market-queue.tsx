import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draw } from "@/entities/operations/types";
import { formatDateTime, getDrawTimingLabel } from "../utils/home-formatters";

export function MarketQueue({ openDraws }: { openDraws: Draw[] }) {
	const twoDCount = openDraws.filter((draw) => draw.gameType === "two_d").length;
	const threeDCount = openDraws.filter((draw) => draw.gameType === "three_d").length;

	return (
		<section className="premium-card overflow-hidden">
			<div className="premium-card-header px-4 py-3 sm:px-5 sm:py-4">
				<div className="flex items-start justify-between gap-3">
					<div>
						<h3 className="mt-1 text-base font-semibold">Open rounds</h3>
					</div>
					<div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
						<span className="rounded-full border border-white/10 bg-white/7 px-2 py-1">
							2D {twoDCount}
						</span>
						<span className="rounded-full border border-white/10 bg-white/7 px-2 py-1">
							3D {threeDCount}
						</span>
					</div>
				</div>
			</div>

			<div className="p-4 sm:p-5">
				{openDraws.length === 0 ? (
					<div className="market-empty-state p-4 text-sm text-muted-foreground">
						No open 2D or 3D rounds right now.
					</div>
				) : (
					<div className="space-y-2">
						{openDraws.slice(0, 4).map((draw) => (
							<Link
								className="market-queue-row group flex items-center justify-between gap-3 px-3 py-3"
								key={draw.id}
								to="/bet"
							>
								<div className="min-w-0">
									<div className="flex items-center gap-2">
										<span className="rounded-md border border-white/10 bg-white/7 px-2 py-0.5 text-xs font-semibold text-white/80">
											{draw.gameType === "three_d" ? "3D" : "2D"}
										</span>
										<span className="truncate text-sm font-semibold">{draw.name}</span>
									</div>
									<div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
										<Clock3 className="size-3" />
										<span>{formatDateTime(draw.closeAt)}</span>
									</div>
								</div>
								<div className="shrink-0 text-right">
									<div className="text-xs font-semibold text-emerald-100">
										{getDrawTimingLabel(draw)}
									</div>
									<div className="mt-1 text-xs text-muted-foreground transition group-hover:text-emerald-100">
										Open
									</div>
								</div>
							</Link>
						))}
					</div>
				)}

				<Button asChild className="mt-4 h-11 w-full" variant="outline">
					<Link to="/bet">
						<span>Open ticket desk</span>
						<ArrowRight className="size-4" />
					</Link>
				</Button>
			</div>
		</section>
	);
}
