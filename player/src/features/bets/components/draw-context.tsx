import type { Draw } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatDateTime, isBettableDraw } from "../utils/bet-formatters";

export function DrawContext({
	draw,
	fallbackId,
	showStatus = true,
}: {
	draw?: Draw;
	fallbackId: string;
	showStatus?: boolean;
}) {
	if (!draw) {
		return (
			<div className="min-w-0 flex-1">
				<div className="font-medium">Draw unavailable</div>
				<div className="mt-1 break-all text-xs text-muted-foreground">
					{fallbackId}
				</div>
			</div>
		);
	}
	const displayStatus =
		draw.status === "open" && !isBettableDraw(draw) ? "closed" : draw.status;

	return (
		<div className="min-w-0 flex-1">
			<div className="font-medium">{draw.name}</div>
			<div className="mt-1 text-xs text-muted-foreground">
				Closes {formatDateTime(draw.closeAt)}
			</div>
			<div className="mt-1.5 flex flex-wrap items-center gap-2">
				{showStatus ? <StatusBadge status={displayStatus} /> : null}
				<span className="text-xs text-muted-foreground">
					Result {draw.result ?? "--"}
				</span>
			</div>
		</div>
	);
}
