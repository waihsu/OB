import { ShieldCheck } from "lucide-react";

export function SummaryStrip({
	actors,
	entities,
	rows,
}: {
	actors: number;
	entities: number;
	rows: number;
}) {
	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Investigation trail</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{rows}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Immutable operator and system events across wallet, bet, draw,
							settlement, and settings workflows.
						</div>
					</div>
					<div className="grid min-w-[230px] grid-cols-2 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Actors</div>
							<div className="ops-value mt-1">{actors}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Entities</div>
							<div className="ops-value mt-1">{entities}</div>
						</div>
					</div>
				</div>
			</div>
			<div className="rounded-sm border border-emerald-300/20 bg-emerald-300/8 p-4">
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<ShieldCheck className="size-5 text-emerald-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">Forensic audit log</div>
						<div className="mt-1 text-xs text-muted-foreground">
							Use actor and entity filters to trace a balance move, draw change,
							or admin action.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
