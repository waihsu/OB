import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatAmount } from "../utils/dashboard-formatters";

export function SummaryStrip({
	alertCount,
	exposure,
	openDraws,
	pendingBets,
}: {
	alertCount: number;
	exposure: number;
	openDraws: number;
	pendingBets: number;
}) {
	const calm = alertCount === 0;

	return (
		<div className="grid min-w-0 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="min-w-0 rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div className="min-w-0">
						<div className="ops-eyebrow">Live operations</div>
						<div className="mt-2 text-2xl font-semibold leading-tight tracking-normal sm:text-3xl sm:leading-none">
							{calm ? "Queues clear" : `${alertCount} queues need review`}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Monitor draw state, live exposure, wallet reconciliation, and settlement from one desk.
						</div>
					</div>
					<div className="grid w-full min-w-0 grid-cols-3 gap-2 sm:w-auto sm:min-w-[260px]">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Open</div>
							<div className="ops-value mt-1">{openDraws}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Bets</div>
							<div className="ops-value mt-1">{pendingBets}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Exposure</div>
							<div className="ops-value mt-1 truncate">{formatAmount(exposure)}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					calm
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-amber-300/25 bg-amber-300/10"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{calm ? (
							<CheckCircle2 className="size-5 text-emerald-200" />
						) : (
							<AlertTriangle className="size-5 text-amber-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{calm ? "No critical operator queue" : "Operator attention required"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{calm
								? "Keep watching live bets and upcoming draw close times."
								: "Prioritize highlighted wallet and draw workflow items first."}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
