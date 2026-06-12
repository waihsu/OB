import { Activity, Clock3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { operationsApi } from "@/entities/operations/api";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { ThaiStockLive } from "@/entities/operations/types";

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

function LiveStat({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border border-white/10 bg-slate-950/24 px-3 py-2">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="numeric mt-1 font-semibold">{value}</div>
		</div>
	);
}

export function ThaiStockLivePanel({
	initialData,
}: {
	initialData?: ThaiStockLive;
}) {
	const live = useQuery({
		queryFn: operationsApi.getThaiStockLive,
		queryKey: queryKeys.thaiStockLive(),
		initialData,
		refetchInterval: 30_000,
		staleTime: 30_000,
	});
	const payload = live.data;

	return (
		<section className="premium-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<div className="flex items-center gap-2 text-sm font-semibold">
					<Activity className="size-4 text-emerald-200" />
					<span>Thai SET live</span>
				</div>
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<Clock3 className="size-3" />
					<span>{payload?.live.time || "Loading"}</span>
				</div>
			</div>
			<div className="grid gap-3 p-3 sm:grid-cols-4">
				<LiveStat label="2D" value={payload?.live.twod ?? "--"} />
				<LiveStat label="SET" value={payload?.live.set ?? "--"} />
				<LiveStat label="Value" value={payload?.live.value ?? "--"} />
				<LiveStat
					label="Updated"
					value={live.isFetching && payload ? "Refreshing" : "Live"}
				/>
			</div>
			{payload?.result.length ? (
				<div className="grid gap-2 border-t border-white/10 p-3 sm:grid-cols-4">
					{payload.result.map((result) => (
						<div
							className="rounded-lg border border-white/10 bg-slate-950/24 px-3 py-2"
							key={result.open_time}
						>
							<div className="text-xs text-muted-foreground">
								{result.open_time}
							</div>
							<div className="numeric mt-1 text-lg font-semibold">
								{result.twod}
							</div>
						</div>
					))}
				</div>
			) : null}
			{live.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(live.error)}
				</div>
			) : null}
		</section>
	);
}
