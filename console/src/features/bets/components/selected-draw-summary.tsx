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
