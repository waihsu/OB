import type { Bet, Draw } from "@/entities/operations/types";
import { DrawStatusBadge } from "./bet-status-badges";
import { displayDrawStatus, getBetContext } from "../utils/draw-state";

export function DrawContext({ bet, draw }: { bet: Bet; draw?: Draw }) {
	const drawStatus = displayDrawStatus(draw);

	return (
		<div className="min-w-0">
			<div className="truncate font-medium">{draw?.name ?? bet.drawId}</div>
			<div className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
				{bet.drawId}
			</div>
			<div className="mt-2 flex flex-wrap items-center gap-2">
				<DrawStatusBadge status={drawStatus} />
				<span className="text-xs text-muted-foreground">
					Result {draw?.result ?? "--"}
				</span>
			</div>
			<div className="mt-2 text-xs text-muted-foreground">
				{getBetContext(bet, draw)}
			</div>
		</div>
	);
}
