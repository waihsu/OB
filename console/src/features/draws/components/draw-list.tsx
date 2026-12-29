import { Loader2 } from "lucide-react";
import type { Draw } from "@/entities/operations/types";
import { DrawActions } from "./draw-actions";
import { MetricCard } from "./metric-card";
import { StatusBadge } from "./status-badge";
import { WorkflowProgress } from "./workflow-progress";
import {
	formatAmount,
	formatDateTime,
	getDrawLabel,
} from "../utils/draw-formatters";
import { displayStatus, isExpiredOpenDraw } from "../utils/draw-status";

export function DrawMobileCard({
	canOperate,
	draw,
}: {
	canOperate: boolean;
	draw: Draw;
}) {
	const status = displayStatus(draw);

	return (
		<div className="ops-panel p-4">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<div className="truncate font-semibold">{draw.name}</div>
					<div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
						<span className="rounded-sm border border-white/10 bg-white/7 px-1.5 py-0.5 font-semibold text-foreground">
							{getDrawLabel(draw.gameType)}
						</span>
						<span className="break-all">{draw.id}</span>
					</div>
				</div>
				<StatusBadge status={status} />
			</div>
			<div className="mt-4 grid gap-2">
				<MetricCard label="Open" value={formatDateTime(draw.openAt)} />
				<MetricCard label="Close" value={formatDateTime(draw.closeAt)} />
				<MetricCard label="Result" value={draw.result ?? "--"} />
			</div>
			<div className="mt-4">
				<WorkflowProgress draw={draw} />
			</div>
			<div className="mt-4">
				<DrawActions canOperate={canOperate} draw={draw} />
			</div>
		</div>
	);
}

export function DrawList({
	canOperate,
	draws,
	isLoading,
}: {
	canOperate: boolean;
	draws: Draw[];
	isLoading: boolean;
}) {
	if (isLoading) {
		return (
			<div className="ops-card flex items-center gap-2 p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading draws</span>
			</div>
		);
	}

	if (draws.length === 0) {
		return (
			<div className="ops-card p-8 text-center text-sm text-muted-foreground">
				No draws match this filter.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Draw lifecycle</h2>
				<div className="text-xs text-muted-foreground">
					{formatAmount(draws.length)} visible
				</div>
			</div>
			<div className="grid gap-3 p-3 md:hidden">
				{draws.map((draw) => (
					<DrawMobileCard canOperate={canOperate} draw={draw} key={draw.id} />
				))}
			</div>
			<div className="hidden overflow-x-auto md:block">
				<table className="table-sticky min-w-[1160px] w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">Draw</th>
							<th className="px-4 py-3 font-medium">Status</th>
							<th className="px-4 py-3 font-medium">Schedule</th>
							<th className="px-4 py-3 font-medium">Result</th>
							<th className="px-4 py-3 font-medium">Workflow</th>
							<th className="px-4 py-3 font-medium">Actions</th>
						</tr>
					</thead>
					<tbody>
						{draws.map((draw) => {
							const status = displayStatus(draw);

							return (
								<tr className="border-t border-white/8 align-top hover:bg-white/[0.03]" key={draw.id}>
									<td className="px-4 py-4">
										<div className="font-medium">{draw.name}</div>
										<div className="mt-1 flex max-w-56 items-center gap-2 text-xs text-muted-foreground">
											<span className="rounded-sm border border-white/10 bg-white/7 px-1.5 py-0.5 font-semibold text-foreground">
												{getDrawLabel(draw.gameType)}
											</span>
											<span className="truncate">{draw.id}</span>
										</div>
									</td>
									<td className="px-4 py-4">
										<div className="space-y-2">
											<StatusBadge status={status} />
											{isExpiredOpenDraw(draw) ? (
												<div className="text-xs text-amber-200">
													Auto-close pending refresh
												</div>
											) : null}
										</div>
									</td>
									<td className="px-4 py-4">
										<div className="space-y-1 text-xs text-muted-foreground">
											<div>
												<span className="text-foreground">Open</span>{" "}
												{formatDateTime(draw.openAt)}
											</div>
											<div>
												<span className="text-foreground">Close</span>{" "}
												{formatDateTime(draw.closeAt)}
											</div>
										</div>
									</td>
									<td className="px-4 py-4">
										<div className="flex size-10 items-center justify-center rounded-sm border border-white/10 bg-white/5 font-mono text-base font-semibold">
											{draw.result ?? "--"}
										</div>
									</td>
									<td className="px-4 py-4">
										<WorkflowProgress draw={draw} />
									</td>
									<td className="px-4 py-4">
										<DrawActions canOperate={canOperate} draw={draw} />
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</section>
	);
}
