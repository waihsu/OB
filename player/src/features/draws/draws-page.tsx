import {
	ChevronLeft,
	ChevronRight,
	Clock3,
	RefreshCcw,
	Trophy,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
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
	result_pending_review: "draw-status-closed",
	resulted: "draw-status-resulted",
	settled: "draw-status-settled",
};

const PAGE_SIZE = 12;

type DrawGameFilter = "all" | "three_d" | "two_d";

const formatDateTime = (value: string, language?: string) =>
	new Intl.DateTimeFormat(language?.toLowerCase().startsWith("my") ? "my-MM" : "en-US", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "Asia/Yangon",
	}).format(new Date(value));

const getMyanmarDateKey = (value: string) => {
	const dateParts = new Intl.DateTimeFormat("en", {
		day: "2-digit",
		month: "2-digit",
		timeZone: "Asia/Yangon",
		year: "numeric",
	})
		.formatToParts(new Date(value))
		.reduce<Record<string, string>>((parts, part) => {
			if (part.type !== "literal") {
				parts[part.type] = part.value;
			}

			return parts;
		}, {});

	return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
};

const formatMyanmarDate = (value: string, language?: string) =>
	new Intl.DateTimeFormat(language?.toLowerCase().startsWith("my") ? "my-MM" : "en-US", {
		dateStyle: "full",
		timeZone: "Asia/Yangon",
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

function DrawCard({ draw, index }: { draw: Draw; index: number }) {
	const { i18n, t } = useTranslation();
	const reduceMotion = useReducedMotion();
	const status = displayStatus(draw);
	const hasResult = Boolean(draw.result);

	return (
		<motion.div
			animate={{ opacity: 1, y: 0 }}
			className={`draw-result-row draw-result-row-${status}`}
			initial={reduceMotion ? false : { opacity: 0, y: 10 }}
			transition={reduceMotion ? { duration: 0 } : { delay: Math.min(index * 0.035, 0.2), duration: 0.2 }}
		>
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
							{t("draws.card.closes", { time: formatDateTime(draw.closeAt, i18n.resolvedLanguage ?? i18n.language) })}
						</div>
					</div>
					<div className="draw-result-meta-grid">
						<div className="draw-result-meta-cell">
							<span>
								{t("draws.card.resultTime")}
							</span>
							<strong>
								{formatDateTime(getResultTime(draw), i18n.resolvedLanguage ?? i18n.language)}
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
						<motion.span
							animate={{ opacity: 1, scale: 1 }}
							className="numeric"
							initial={reduceMotion ? false : { opacity: 0, scale: 0.82 }}
							key={draw.result ?? "pending"}
							transition={
								reduceMotion
									? { duration: 0 }
									: { damping: 18, stiffness: 280, type: "spring" }
							}
						>
							{draw.result ?? "--"}
						</motion.span>
					</div>
				</div>
			</div>
		</motion.div>
	);
}

function DrawResultSkeleton() {
	return (
		<div aria-hidden="true" className="draw-result-skeleton">
			<div className="draw-result-skeleton-copy">
				<span />
				<span />
			</div>
			<div className="draw-result-skeleton-meta">
				<span />
				<span />
			</div>
			<div className="draw-result-skeleton-number" />
		</div>
	);
}

export function DrawsPage() {
	const { i18n, t } = useTranslation();
	const queryClient = useQueryClient();
	const [page, setPage] = useState(0);
	const [gameFilter, setGameFilter] = useState<DrawGameFilter>("all");
	const drawFilters = {
		limit: PAGE_SIZE + 1,
		offset: page * PAGE_SIZE,
	};
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws(drawFilters),
		queryKey: queryKeys.draws(drawFilters),
	});
	const allRows = (draws.data ?? []).slice(0, PAGE_SIZE);
	const rows = useMemo(
		() =>
			gameFilter === "all"
				? allRows
				: allRows.filter((draw) => draw.gameType === gameFilter),
		[allRows, gameFilter],
	);
	const resultGroups = useMemo(() => {
		const groups = new Map<string, Draw[]>();

		for (const draw of rows) {
			const key = getMyanmarDateKey(getResultTime(draw));
			groups.set(key, [...(groups.get(key) ?? []), draw]);
		}

		return [...groups.entries()].map(([key, groupRows]) => ({
			key,
			resultAt: getResultTime(groupRows[0]),
			rows: groupRows,
		}));
	}, [rows]);
	const hasNextPage = (draws.data?.length ?? 0) > PAGE_SIZE;
	const start = page * PAGE_SIZE + 1;
	const end = start + rows.length - 1;
	const liveCount = allRows.filter((draw) => isBettableDraw(draw)).length;
	const resultedCount = allRows.filter((draw) =>
		["resulted", "settled"].includes(draw.status),
	).length;
	const latestResult = allRows.find((draw) => draw.result);
	const filters: { label: string; value: DrawGameFilter }[] = [
		{ label: t("draws.filters.all"), value: "all" },
		{ label: t("draws.filters.twoD"), value: "two_d" },
		{ label: t("draws.filters.threeD"), value: "three_d" },
	];

	const selectGameFilter = (value: DrawGameFilter) => {
		setGameFilter(value);
		setPage(0);
	};
	const getResultGroupLabel = (resultAt: string) => {
		const resultDate = getMyanmarDateKey(resultAt);
		const today = getMyanmarDateKey(new Date().toISOString());
		const yesterday = getMyanmarDateKey(
			new Date(Date.now() - 24 * 60 * 60 * 1_000).toISOString(),
		);

		if (resultDate === today) {
			return t("draws.groups.today");
		}

		if (resultDate === yesterday) {
			return t("draws.groups.yesterday");
		}

		return formatMyanmarDate(resultAt, i18n.resolvedLanguage ?? i18n.language);
	};

	return (
		<div className="operations-page operations-page-draws space-y-4 sm:space-y-5">
			<ThaiStockLivePanel />

			<section className="surface-header results-command-header">
				<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
					<div>
						<h1 className="text-xl font-semibold">{t("draws.header.title")}</h1>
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
				<div className="results-command-footer">
					<div
						aria-label={t("draws.filters.label")}
						className="results-filter-tabs"
						role="tablist"
					>
						{filters.map((filter) => {
							const isActive = gameFilter === filter.value;

							return (
								<button
									aria-selected={isActive}
									className="results-filter-tab"
									key={filter.value}
									onClick={() => selectGameFilter(filter.value)}
									role="tab"
									type="button"
								>
									{isActive ? (
										<motion.span
											className="results-filter-active-pill"
											layoutId="draws-game-filter"
											transition={{ damping: 26, stiffness: 350, type: "spring" }}
										/>
									) : null}
									<span>{filter.label}</span>
								</button>
							);
						})}
					</div>
					<Button
						className="results-refresh-button w-full sm:w-auto"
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
				<div className="draws-state draws-state-error" role="alert">
					<span>{getErrorMessage(draws.error)}</span>
					<Button
						onClick={() =>
							void queryClient.invalidateQueries({ queryKey: queryKeys.draws() })
						}
						size="sm"
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-3.5" />
						<span>{t("draws.header.refresh")}</span>
					</Button>
				</div>
			) : null}

			{!draws.isError ? (
				<section className="premium-card draws-board-card overflow-hidden">
				<div className="draws-board-header">
					<div className="min-w-0">
						<div className="flex items-center gap-2 text-sm font-semibold">
						<Trophy className="size-4 text-emerald-200" />
						<span>{t("draws.board.title")}</span>
						</div>
						<div className="draws-board-subtitle">
							{t("draws.board.officialCount", { count: resultedCount })}
						</div>
					</div>
					<div className="flex items-center gap-2 text-xs text-muted-foreground">
						<Clock3 className="size-3" />
						<span>{t("draws.board.autoRefresh")}</span>
					</div>
				</div>

				{draws.isPending ? (
					<div className="draws-skeleton-list" aria-label={t("draws.board.loading")}>
						<DrawResultSkeleton />
						<DrawResultSkeleton />
						<DrawResultSkeleton />
					</div>
				) : rows.length === 0 ? (
					<div className="draws-empty">
						<Trophy className="size-6" />
						<span>{t("draws.board.empty")}</span>
						<span className="draws-empty-hint">{t("draws.board.emptyHint")}</span>
					</div>
				) : (
					<div className="draws-result-groups p-2 sm:p-3">
						{resultGroups.map((group, groupIndex) => (
							<section className="draws-result-group" key={group.key}>
								<div className="draws-result-group-header">
									<span>{getResultGroupLabel(group.resultAt)}</span>
									<span className="numeric">
										{t("draws.groups.rounds", { count: group.rows.length })}
									</span>
								</div>
								<div className="grid gap-2">
									{group.rows.map((draw, index) => (
										<DrawCard
											draw={draw}
											index={groupIndex * PAGE_SIZE + index}
											key={draw.id}
										/>
									))}
								</div>
							</section>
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
			) : null}
		</div>
	);
}
