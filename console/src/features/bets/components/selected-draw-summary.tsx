import type { Draw } from "@/entities/operations/types";
import { DrawStatusBadge } from "./bet-status-badges";
import { formatDateTime } from "../utils/bet-formatters";
import { displayDrawStatus } from "../utils/draw-state";

export function SelectedDrawSummary({ draw }: { draw?: Draw }) {
	if (!draw) {
		return null;
	}

	return (
		<div className="border-t border-white/10 px-4 py-2.5 text-sm">
			<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<span className="mr-2 rounded-sm border border-white/10 bg-white/7 px-1.5 py-0.5 text-xs font-semibold">
						{draw.gameType === "three_d" ? "3D" : "2D"}
					</span>
					<span className="font-medium">{draw.name}</span>
					<span className="text-muted-foreground">
						{" "}
						closes {formatDateTime(draw.closeAt)}
					</span>
				</div>
				<div className="flex items-center gap-2">
					<DrawStatusBadge status={displayDrawStatus(draw)} />
					<span className="text-muted-foreground">
						Result {draw.result ?? "--"}
					</span>
				</div>
			</div>
		</div>
	);
}
