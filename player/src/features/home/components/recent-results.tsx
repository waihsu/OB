import type { Draw } from "@/entities/operations/types";
import { formatDateTime } from "../utils/home-formatters";

export function RecentResults({ rows }: { rows: Draw[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No results yet.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.map((draw) => (
				<div
					className="result-row flex items-center justify-between gap-4 px-4 py-3"
					key={draw.id}
				>
					<div className="min-w-0">
						<div className="truncate text-sm font-semibold">{draw.name}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{formatDateTime(draw.closeAt)}
						</div>
					</div>
					<div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-emerald-300/12 text-lg font-semibold text-emerald-100 ring-1 ring-emerald-300/25">
						<span className="numeric">{draw.result ?? "--"}</span>
					</div>
				</div>
			))}
		</div>
	);
}
