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
	const gameLabel = draw?.gameType === "three_d" ? "3D" : "2D";
	const digitLabel = draw?.gameType === "three_d" ? "000-999" : "00-99";

	if (!draw) {
		return (
			<div className="premium-card p-4 sm:p-5 xl:p-6">
				<div className="flex items-start justify-between gap-4">
					<div>
						<div className="section-eyebrow">Market</div>
						<h2 className="mt-1 text-lg font-semibold sm:text-xl">
							No open market
						</h2>
						<p className="mt-2 max-w-xl text-sm text-muted-foreground">
							New 2D rounds appear automatically. 3D rounds open when an admin publishes them.
						</p>
					</div>
					<div className="rounded-lg border border-white/10 bg-white/7 p-2 text-muted-foreground">
						<Clock3 className="size-5" />
					</div>
				</div>

				{latestDraw ? (
					<div className="mt-4 rounded-lg border border-white/10 bg-white/6 p-3 sm:p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<div className="text-sm font-semibold">{latestDraw.name}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									Latest tracked draw closed {formatDateTime(latestDraw.closeAt)}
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
		<div className="premium-card draw-spotlight-card p-4 sm:p-5">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div className="min-w-0">
					<div className="section-eyebrow">Priority market</div>
					<h2 className="mt-1 text-xl font-semibold sm:text-2xl">{draw.name}</h2>
					<p className="mt-2 text-sm text-muted-foreground">
						{gameLabel} range {digitLabel} · closes {formatDateTime(draw.closeAt)}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<div className="rounded-full border border-white/12 bg-white/7 px-3 py-1 text-xs font-semibold text-white/80">
						{gameLabel}
					</div>
					<div className="rounded-full border border-emerald-300/30 bg-emerald-300/12 px-3 py-1 text-xs font-semibold text-emerald-100">
						{getDrawTimingLabel(draw)}
					</div>
					<StatusBadge status={draw.status} />
				</div>
			</div>

			<div className="mt-5 grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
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

			<div className="mt-5">
				<Button asChild className="h-12 w-full">
					<Link to="/bet">
						<Receipt className="size-4" />
						<span>Place bet</span>
						<ArrowRight className="size-4" />
					</Link>
				</Button>
			</div>
		</div>
	);
}
