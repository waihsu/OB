import type { Draw } from "@/entities/operations/types";
import { formatDateTime, getResultTime } from "../utils/home-formatters";

export function RecentResults({ rows }: { rows: Draw[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No results yet.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.map((draw) => (
				<div
					className="activity-row flex items-center justify-between gap-4 px-3 py-3"
					key={draw.id}
				>
					<div className="min-w-0">
						<div className="truncate text-sm font-semibold">{draw.name}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{formatDateTime(getResultTime(draw))}
						</div>
					</div>
					<div className="result-number-chip flex size-11 shrink-0 items-center justify-center rounded-lg text-lg font-semibold">
						<span className="numeric">{draw.result ?? "--"}</span>
					</div>
				</div>
			))}
		</div>
	);
}
