import {
	ChevronLeft,
	ChevronRight,
	Clock3,
	Loader2,
	RefreshCcw,
	Trophy,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type { Draw, DrawStatus } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { ThaiStockLivePanel } from "./thai-stock-live-panel";

const statusTone: Record<DrawStatus, string> = {
	cancelled: "draw-status-cancelled",
	closed: "draw-status-closed",
	draft: "draw-status-draft",
	open: "draw-status-open",
	resulted: "draw-status-resulted",
	settled: "draw-status-settled",
};

const PAGE_SIZE = 12;

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getMyanmarClock = (value: string) =>
	new Intl.DateTimeFormat("en-GB", {
		hour: "2-digit",
		hourCycle: "h23",
		minute: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(new Date(value));

const getTwoDResultOffsetMinutes = (closeAt: string) => {
	const clock = getMyanmarClock(closeAt);

	if (clock === "11:45" || clock === "16:15") {
		return 15;
	}

	if (clock === "11:31") {
		return 29;
	}

	return 30;
};

const getResultTime = (draw: Draw) =>
	draw.gameType === "two_d"
		? new Date(
				Date.parse(draw.closeAt) + getTwoDResultOffsetMinutes(draw.closeAt) * 60_000,
			).toISOString()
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
		<div className="draw-stat-tile">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="numeric mt-0.5 truncate font-semibold">{value}</div>
		</div>
	);
}

function DrawCard({ draw }: { draw: Draw }) {
	const { t } = useTranslation();
	const status = displayStatus(draw);
	const hasResult = Boolean(draw.result);

	return (
		<div className={`draw-result-row draw-result-row-${status}`}>
			<div className="draw-result-row-main">
				<div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.46fr)] lg:items-center">
					<div className="min-w-0">
						<div className="draw-result-title-row">
							<div className="draw-result-name">{draw.name}</div>
							<div className="draw-game-badge">
								{draw.gameType === "three_d" ? "3D" : "2D"}
							</div>
							<div className={`draw-status-pill ${statusTone[status]}`}>
								{t(`draws.status.${status}`)}
							</div>
						</div>
						<div className="draw-result-subline">
							{t("draws.card.closes", { time: formatDateTime(draw.closeAt) })}
						</div>
					</div>
					<div className="draw-result-meta-grid">
						<div className="draw-result-meta-cell">
							<span>
								{t("draws.card.resultTime")}
							</span>
							<strong>
								{formatDateTime(getResultTime(draw))}
							</strong>
						</div>
						<div className="draw-result-meta-cell">
							<span>
								{t("draws.card.outcome")}
							</span>
							<strong>
								{hasResult ? t("draws.card.confirmed") : t("draws.card.waiting")}
							</strong>
						</div>
					</div>
				</div>
				<div
					className={[
						"draw-result-score-card",
						hasResult
							? "draw-result-score-card-ready"
							: "draw-result-score-card-waiting",
					].join(" ")}
				>
					<div className="min-w-0">
						<div className="draw-result-score-label">
							{t("draws.card.result")}
						</div>
						<div className="draw-result-score-caption">
							{hasResult ? t("draws.card.official") : t("draws.card.awaiting")}
						</div>
					</div>
					<div className="draw-result-number-box">
						<span className="numeric">{draw.result ?? "--"}</span>
					</div>
				</div>
			</div>
		</div>
	);
}

export function DrawsPage() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [page, setPage] = useState(0);
	const drawFilters = {
		limit: PAGE_SIZE + 1,
		offset: page * PAGE_SIZE,
	};
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws(drawFilters),
		queryKey: queryKeys.draws(drawFilters),
	});
	const rows = (draws.data ?? []).slice(0, PAGE_SIZE);
	const hasNextPage = (draws.data?.length ?? 0) > PAGE_SIZE;
	const start = page * PAGE_SIZE + 1;
	const end = start + rows.length - 1;
	const liveCount = rows.filter((draw) => isBettableDraw(draw)).length;
	const resultedCount = rows.filter((draw) =>
		["resulted", "settled"].includes(draw.status),
	).length;
	const latestResult = rows.find((draw) => draw.result);

	return (
		<div className="operations-page operations-page-draws space-y-4 sm:space-y-5">
			<ThaiStockLivePanel />

			<section className="surface-header">
				<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
					<div>
						<div className="section-eyebrow">{t("draws.header.market")}</div>
						<h2 className="text-xl font-semibold">{t("draws.header.title")}</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("draws.header.description")}
						</p>
					</div>
					<div className="grid min-w-0 grid-cols-3 gap-2 sm:min-w-96">
						<DrawStat label={t("draws.header.live")} value={String(liveCount)} />
						<DrawStat label={t("draws.header.resulted")} value={String(resultedCount)} />
						<DrawStat label={t("draws.header.latest")} value={latestResult?.result ?? "--"} />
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
						<span>{t("draws.header.refresh")}</span>
					</Button>
				</div>
			</section>

			{draws.isError ? (
				<div className="draws-state text-destructive">{getErrorMessage(draws.error)}</div>
			) : null}

			<section className="premium-card draws-board-card overflow-hidden">
				<div className="draws-board-header">
					<div className="flex items-center gap-2 text-sm font-semibold">
						<Trophy className="size-4 text-emerald-200" />
						<span>{t("draws.board.title")}</span>
					</div>
					<div className="flex items-center gap-2 text-xs text-muted-foreground">
						<Clock3 className="size-3" />
						<span>{t("draws.board.autoRefresh")}</span>
					</div>
				</div>

				{draws.isPending ? (
					<div className="draws-state">
						<Loader2 className="size-4 animate-spin" />
						<span>{t("draws.board.loading")}</span>
					</div>
				) : rows.length === 0 ? (
					<div className="draws-empty">
						<Trophy className="size-6" />
						{t("draws.board.empty")}
					</div>
				) : (
					<div className="grid gap-2 p-2 sm:p-3">
						{rows.map((draw) => (
							<DrawCard draw={draw} key={draw.id} />
						))}
					</div>
				)}
				{rows.length > 0 ? (
					<div className="flex flex-col gap-3 border-t border-white/10 px-3 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
						<div>
							{t("draws.pagination.showing", { end, start })}
						</div>
						<div className="flex items-center gap-2">
							<Button
								disabled={page === 0 || draws.isFetching}
								onClick={() => setPage((value) => Math.max(0, value - 1))}
								size="sm"
								type="button"
								variant="outline"
							>
								<ChevronLeft className="size-4" />
								<span>{t("draws.pagination.prev")}</span>
							</Button>
							<div className="min-w-16 text-center">
								{t("draws.pagination.page", { page: page + 1 })}
							</div>
							<Button
								disabled={!hasNextPage || draws.isFetching}
								onClick={() => setPage((value) => value + 1)}
								size="sm"
								type="button"
								variant="outline"
							>
								<span>{t("draws.pagination.next")}</span>
								<ChevronRight className="size-4" />
							</Button>
						</div>
					</div>
				) : null}
			</section>
		</div>
	);
}
