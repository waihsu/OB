import { Clock3, Loader2, RefreshCcw, Trophy } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type { Draw, DrawStatus } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { ThaiStockLivePanel } from "./thai-stock-live-panel";

const statusTone: Record<DrawStatus, string> = {
	cancelled: "text-rose-700",
	closed: "text-slate-700",
	draft: "text-amber-700",
	open: "text-emerald-700",
	resulted: "text-blue-700",
	settled: "text-emerald-700",
};

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getResultTime = (draw: Draw) =>
	draw.name.startsWith("Thai 2D ")
		? new Date(Date.parse(draw.closeAt) + 30 * 60_000).toISOString()
		: draw.closeAt;

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

const displayStatus = (draw: Draw): DrawStatus =>
	draw.status === "open" && !isBettableDraw(draw) ? "closed" : draw.status;

function DrawStat({ label, value }: { label: string; value: string }) {
	return (
		<div className="min-w-0 rounded-lg border border-white/10 bg-slate-950/24 px-3 py-2">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="numeric mt-1 truncate font-semibold">{value}</div>
		</div>
	);
}

function DrawCard({ draw }: { draw: Draw }) {
	const status = displayStatus(draw);
	const hasResult = Boolean(draw.result);

	return (
		<div className="rounded-lg border border-white/10 bg-white/6 p-3 transition-colors hover:border-emerald-300/35 hover:bg-white/8 sm:p-4">
			<div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.35fr)] lg:items-center">
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-2">
						<div className="truncate font-semibold">{draw.name}</div>
						<div className="rounded-lg border border-white/10 bg-white/7 px-2 py-1 text-xs font-semibold">
							{draw.gameType === "three_d" ? "3D" : "2D"}
						</div>
						<div className={`status-pill bg-white/90 capitalize ${statusTone[status]}`}>
							{status}
						</div>
					</div>
					<div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
						<DrawStat label="Bet closes" value={formatDateTime(draw.closeAt)} />
						<DrawStat label="Result time" value={formatDateTime(getResultTime(draw))} />
					</div>
				</div>
				<div
					className={[
						"flex min-h-20 items-center justify-between gap-3 rounded-lg border px-3 py-2.5 sm:min-h-24 sm:px-4 sm:py-3",
						hasResult
							? "border-emerald-300/25 bg-emerald-300/10"
							: "border-white/10 bg-slate-950/24",
					].join(" ")}
				>
					<div>
						<div className="text-xs font-semibold uppercase text-muted-foreground">
							Result
						</div>
						<div className="mt-1 text-sm text-muted-foreground">
							{hasResult ? "Official outcome" : "Awaiting result"}
						</div>
					</div>
					<div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white/8 text-xl font-semibold ring-1 ring-white/10 sm:size-14">
						<span className="numeric">{draw.result ?? "--"}</span>
					</div>
				</div>
			</div>
		</div>
	);
}

export function DrawsPage() {
	const queryClient = useQueryClient();
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws(),
		queryKey: queryKeys.draws(),
	});
	const rows = draws.data ?? [];
	const liveCount = rows.filter((draw) => isBettableDraw(draw)).length;
	const resultedCount = rows.filter((draw) =>
		["resulted", "settled"].includes(draw.status),
	).length;
	const latestResult = rows.find((draw) => draw.result);

	return (
		<div className="space-y-4 sm:space-y-5">
			<ThaiStockLivePanel />

			<section className="surface-header">
				<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
					<div>
						<div className="section-eyebrow">Market</div>
						<h2 className="text-xl font-semibold">Results</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Track live rounds and confirmed outcomes.
						</p>
					</div>
					<div className="grid min-w-0 grid-cols-3 gap-2 sm:min-w-96">
						<DrawStat label="Live" value={String(liveCount)} />
						<DrawStat label="Resulted" value={String(resultedCount)} />
						<DrawStat label="Latest" value={latestResult?.result ?? "--"} />
					</div>
				</div>
				<div className="mt-4 flex justify-end">
					<Button
						className="w-full sm:w-auto"
						onClick={() =>
							void queryClient.invalidateQueries({ queryKey: queryKeys.draws() })
						}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
			</section>

			{draws.isError ? (
				<div className="text-sm text-destructive">{getErrorMessage(draws.error)}</div>
			) : null}

			<section className="premium-card overflow-hidden">
				<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
					<div className="flex items-center gap-2 text-sm font-semibold">
						<Trophy className="size-4 text-emerald-200" />
						<span>Draw board</span>
					</div>
					<div className="flex items-center gap-2 text-xs text-muted-foreground">
						<Clock3 className="size-3" />
						<span>Auto refresh</span>
					</div>
				</div>

				{draws.isPending ? (
					<div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
						<Loader2 className="size-4 animate-spin" />
						<span>Loading draws</span>
					</div>
				) : rows.length === 0 ? (
					<div className="px-4 py-8 text-center text-sm text-muted-foreground">
						No draws available yet.
					</div>
				) : (
					<div className="grid gap-3 p-3 sm:p-4">
						{rows.map((draw) => (
							<DrawCard draw={draw} key={draw.id} />
						))}
					</div>
				)}
			</section>
		</div>
	);
}
