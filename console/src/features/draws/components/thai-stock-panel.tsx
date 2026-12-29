import { Activity, Loader2, RefreshCcw, Clock3 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { MetricCard } from "./metric-card";
import { formatClockTime, getErrorMessage } from "../utils/draw-formatters";

export const LIVE_REFRESH_MS = 30_000;

export function ThaiStockPanel({ canOperate }: { canOperate: boolean }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [now, setNow] = useState(Date.now());
	const live = useQuery({
		queryFn: operationsApi.getThaiStockLive,
		queryKey: queryKeys.thaiStockLive(),
		refetchInterval: LIVE_REFRESH_MS,
	});
	const syncDraws = useMutation({
		mutationFn: operationsApi.syncThaiStockDraws,
		onSuccess: async (result) => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.audit() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.thaiStockLive() });
			showToast({
				message: `Created ${result.created}, updated ${result.updated}, results ${result.resulted}.`,
				title: "Thai stock synced",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Thai stock sync failed",
				tone: "error",
			});
		},
	});
	const payload = live.data;
	const refreshProgress = useMemo(() => {
		if (!live.dataUpdatedAt) {
			return 0;
		}

		return Math.min(100, Math.max(0, ((now - live.dataUpdatedAt) / LIVE_REFRESH_MS) * 100));
	}, [live.dataUpdatedAt, now]);
	const twodKey = `${payload?.live.twod ?? "--"}-${payload?.live.time ?? "loading"}`;

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1_000);

		return () => window.clearInterval(timer);
	}, []);

	return (
		<section className="ops-card">
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">Thai stock 2D</div>
					<h2 className="ops-title-sm mt-1">Live draw feed</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Live SET data. Betting closes at 11:00 AM for the 12:00 PM draw and 3:00 PM for the 4:30 PM draw (Myanmar time).
					</p>
				</div>
				<Button
					disabled={!canOperate || syncDraws.isPending}
					onClick={() => syncDraws.mutate()}
					type="button"
					variant="outline"
				>
					{syncDraws.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<RefreshCcw className="size-4" />
					)}
					<span>Sync</span>
				</Button>
			</div>
			<div className="h-1 origin-left bg-secondary transition-[width] duration-1000 ease-linear" style={{ width: `${100 - refreshProgress}%` }} />
			<div className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-5">
				<div className="ops-metric border-secondary/30 bg-secondary/10">
					<div className="flex items-center justify-between gap-3">
						<div className="text-xs text-muted-foreground">Live 2D</div>
						<Activity className={["size-4 text-secondary", live.isFetching ? "animate-pulse" : ""].join(" ")} />
					</div>
					<div className="ops-live-value mt-1" key={twodKey}>
						{payload?.live.twod ?? "--"}
					</div>
				</div>
				<MetricCard label="SET" value={payload?.live.set ?? "--"} />
				<MetricCard label="Value" value={payload?.live.value ?? "--"} />
				<MetricCard
					icon={Clock3}
					label="Feed time"
					value={payload?.live.time || "Loading"}
				/>
				<MetricCard label="Checked" value={formatClockTime(now)} />
			</div>
			{payload?.result.length ? (
				<div className="grid gap-2 border-t border-white/10 p-3 sm:grid-cols-4">
					{payload.result.map((result) => (
						<div className="ops-panel p-3" key={result.open_time}>
							<div className="text-xs text-muted-foreground">{result.open_time}</div>
							<div className="ops-value mt-1">{result.twod}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								SET {result.set}
							</div>
						</div>
					))}
				</div>
			) : null}
			{live.isError || syncDraws.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(live.error ?? syncDraws.error)}
				</div>
			) : null}
		</section>
	);
}
