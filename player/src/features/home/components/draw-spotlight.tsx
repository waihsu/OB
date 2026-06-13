import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3, Receipt, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draw } from "@/entities/operations/types";
import { DrawMetric } from "./draw-metric";
import { StatusBadge } from "./status-badge";
import {
	formatDateTime,
	getDrawTimingLabel,
	getResultTime,
	isBettableDraw,
} from "../utils/home-formatters";

export function DrawSpotlight({
	draw,
	latestDraw,
}: {
	draw?: Draw;
	latestDraw?: Draw;
}) {
	if (!draw) {
		return (
			<div className="premium-card p-5">
				<div className="flex items-start justify-between gap-4">
					<div>
						<div className="section-eyebrow">Market</div>
						<h2 className="mt-1 text-xl font-semibold">No live draw right now</h2>
						<p className="mt-2 max-w-xl text-sm text-muted-foreground">
							New rounds will appear here as soon as betting is open.
						</p>
					</div>
					<div className="rounded-lg border border-white/10 bg-white/7 p-2 text-muted-foreground">
						<Clock3 className="size-5" />
					</div>
				</div>

				{latestDraw ? (
					<div className="mt-5 rounded-lg border border-white/10 bg-white/6 p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<div className="text-sm font-semibold">{latestDraw.name}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									Last close {formatDateTime(latestDraw.closeAt)}
								</div>
							</div>
							<StatusBadge
								status={
									latestDraw.status === "open" && !isBettableDraw(latestDraw)
										? "closed"
										: latestDraw.status
								}
							/>
						</div>
					</div>
				) : null}
			</div>
		);
	}

	return (
		<div className="premium-card overflow-hidden">
			<div className="premium-card-header px-5 py-4">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div>
						<div className="section-eyebrow">Live draw</div>
						<h2 className="mt-1 text-2xl font-semibold">{draw.name}</h2>
						<p className="mt-2 text-sm text-muted-foreground">
							Bet closes {formatDateTime(draw.closeAt)}
						</p>
					</div>
					<div className="flex items-center gap-2">
						<div className="rounded-full border border-emerald-300/30 bg-emerald-300/12 px-3 py-1 text-xs font-semibold text-emerald-100">
							{getDrawTimingLabel(draw)}
						</div>
						<StatusBadge status={draw.status} />
					</div>
				</div>
			</div>

			<div className="p-5">
				<div className="grid gap-3 sm:grid-cols-3">
					<DrawMetric
						icon={Clock3}
						label="Bet closes"
						value={formatDateTime(draw.closeAt)}
					/>
					<DrawMetric
						icon={ShieldCheck}
						label="Result time"
						value={formatDateTime(getResultTime(draw))}
					/>
					<DrawMetric icon={Receipt} label="Result" value={draw.result ?? "Pending"} />
				</div>

				<div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="text-sm text-muted-foreground">
						Choose numbers and submit before the draw closes.
					</div>
					<Button asChild className="h-12 w-full sm:w-auto">
						<Link to="/bet">
							<Receipt className="size-4" />
							<span>Place bet</span>
							<ArrowRight className="size-4" />
						</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
