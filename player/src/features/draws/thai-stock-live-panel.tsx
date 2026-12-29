import { Activity, Clock3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { operationsApi } from "@/entities/operations/api";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import type { ThaiStockLive } from "@/entities/operations/types";

const LIVE_REFRESH_MS = 30_000;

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
		<div className="live-stat-card px-4 py-3">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="numeric mt-1 font-semibold">{value}</div>
		</div>
	);
}

const formatClockTime = (value: number, language?: string) =>
	new Intl.DateTimeFormat(language?.toLowerCase().startsWith("my") ? "my-MM" : "en-US", {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(value);

const formatResultSlot = (value: string) => {
	const normalized = value.length === 5 ? `${value}:00` : value;

	if (normalized === "12:01:00") {
		return "12:00 PM";
	}

	if (normalized === "16:30:00") {
		return "04:30 PM";
	}

	return value;
};

export function ThaiStockLivePanel({
	initialData,
}: {
	initialData?: ThaiStockLive;
}) {
	const { i18n, t } = useTranslation();
	const [now, setNow] = useState(Date.now());
	const live = useQuery({
		queryFn: operationsApi.getThaiStockLive,
		queryKey: queryKeys.thaiStockLive(),
		initialData,
		refetchInterval: LIVE_REFRESH_MS,
		staleTime: LIVE_REFRESH_MS,
	});
	const payload = live.data;
	const hasLiveValue = Boolean(payload?.live.twod && payload.live.twod !== "--");
	const refreshProgress = useMemo(() => {
		if (!live.dataUpdatedAt) {
			return 0;
		}

		return Math.min(100, Math.max(0, ((now - live.dataUpdatedAt) / LIVE_REFRESH_MS) * 100));
	}, [live.dataUpdatedAt, now]);
	const timeKey = payload?.live.time || "loading";
	const twodKey = `${payload?.live.twod ?? "--"}-${timeKey}`;

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1_000);

		return () => window.clearInterval(timer);
	}, []);

	return (
		<section className="live-market-card overflow-hidden">
			<div className="live-market-header flex items-center justify-between gap-3 px-4 py-3">
				<div className="flex items-center gap-2 text-sm font-semibold">
					<Activity className="size-4 text-emerald-200" />
					<span>{t("draws.live.setLive")}</span>
				</div>
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<Clock3 className="size-3" />
					<span className="numeric" key={timeKey}>
						{payload?.live.time || t("draws.live.loading")}
					</span>
				</div>
			</div>
			<div className="live-refresh-track">
				<div
					className="live-refresh-fill"
					style={{ width: `${100 - refreshProgress}%` }}
				/>
			</div>
			<div className="live-market-grid grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.45fr)]">
				<div className="live-primary-tile">
					<div className="flex items-center justify-between gap-3">
						<div>
							<div className="mt-1 text-xs text-muted-foreground">
								{t("draws.live.setSource")}
							</div>
						</div>
						<div className={["flex items-center gap-1.5 text-xs font-semibold", hasLiveValue ? "text-emerald-100" : "text-muted-foreground"].join(" ")}>
							<span className={["size-2 rounded-full", hasLiveValue ? "bg-emerald-300" : "bg-muted-foreground", live.isFetching && hasLiveValue ? "animate-ping" : ""].join(" ")} />
							<span>
								{live.isError && hasLiveValue
									? t("draws.live.stale")
									: live.isFetching && hasLiveValue
										? t("draws.live.refreshing")
										: hasLiveValue
											? t("draws.live.live")
											: live.isError
												? t("draws.live.unavailable")
												: live.isFetching
													? t("draws.live.loading")
													: t("draws.live.waiting")}
							</span>
						</div>
					</div>
					<div className="live-twod-number numeric mt-2 font-semibold" key={twodKey}>
						{payload?.live.twod ?? "--"}
					</div>
					<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
						<span>SET {payload?.live.set ?? "--"}</span>
						<span className="text-white/20">/</span>
						<span>{t("draws.live.value")} {payload?.live.value ?? "--"}</span>
					</div>
				</div>
				<div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
					<LiveStat label="SET" value={payload?.live.set ?? "--"} />
					<LiveStat label={t("draws.live.value")} value={payload?.live.value ?? "--"} />
						<LiveStat label={t("draws.live.checked")} value={formatClockTime(now, i18n.resolvedLanguage ?? i18n.language)} />
				</div>
			</div>
			{payload?.result.length ? (
				<div className="live-result-strip grid gap-2 p-4 pt-0 sm:grid-cols-2">
					{payload.result.map((result) => (
						<div
							className="live-result-tile px-3 py-2"
							key={result.open_time}
						>
							<div className="text-xs text-muted-foreground">
								{formatResultSlot(result.open_time)}
							</div>
							<div className="live-result-number numeric mt-1 text-lg font-semibold" key={`${result.open_time}-${result.twod}`}>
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
