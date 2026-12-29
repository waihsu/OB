import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { operationsApi } from "@/entities/operations/api";
import type { PlayerHomeDashboard } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	getWonBetCount,
	isBettableDraw,
	isTodayInMyanmar,
} from "../utils/home-formatters";

const LIVE_REFRESH_MS = 30_000;

const withoutDuplicateIds = <Item extends { id: string }>(items: Item[]) => {
	const seen = new Set<string>();

	return items.filter((item) => {
		if (seen.has(item.id)) {
			return false;
		}

		seen.add(item.id);
		return true;
	});
};

export function useHomePage() {
	const queryClient = useQueryClient();
	const dashboardQuery = useQuery<PlayerHomeDashboard>({
		queryFn: operationsApi.getHomeDashboard,
		queryKey: queryKeys.dashboard(),
	});

	useEffect(() => {
		if (dashboardQuery.data?.thaiStockLive) {
			queryClient.setQueryData(
				queryKeys.thaiStockLive(),
				dashboardQuery.data.thaiStockLive,
			);
		}
	}, [dashboardQuery.data?.thaiStockLive, queryClient]);

	const thaiStockLiveQuery = useQuery({
		enabled: dashboardQuery.isSuccess,
		initialData: () =>
			queryClient.getQueryData(queryKeys.thaiStockLive()) ??
			dashboardQuery.data?.thaiStockLive,
		initialDataUpdatedAt: () =>
			queryClient.getQueryState(queryKeys.thaiStockLive())?.dataUpdatedAt ??
			dashboardQuery.dataUpdatedAt,
		queryFn: operationsApi.getThaiStockLive,
		queryKey: queryKeys.thaiStockLive(),
		refetchInterval: LIVE_REFRESH_MS,
		staleTime: LIVE_REFRESH_MS,
	});
	const player = dashboardQuery.data?.player;
	const draws = withoutDuplicateIds(dashboardQuery.data?.draws ?? []);
	const pendingBets = withoutDuplicateIds(dashboardQuery.data?.pendingBets ?? []);
	const allBets = withoutDuplicateIds(dashboardQuery.data?.recentBets ?? []);
	const now = Date.now();
	const openDraws = draws
		.filter((draw) => isBettableDraw(draw, now))
		.sort((left, right) => Date.parse(left.closeAt) - Date.parse(right.closeAt));
	const nextDraw = openDraws[0];
	const latestVisibleDraw = draws[0];
	const drawsById = new Map(draws.map((draw) => [draw.id, draw]));
	const recentResults = draws
		.filter((draw) => isTodayInMyanmar(draw.closeAt, now))
		.filter((draw) => ["resulted", "settled"].includes(draw.status))
		.slice(0, 2);
	const todayBets = allBets.filter((bet) => isTodayInMyanmar(bet.createdAt, now));

	return {
		allBets,
		dashboardQuery,
		drawsById,
		latestVisibleDraw,
		nextDraw,
		openDraws,
		pendingBets,
		player,
		recentResults,
		thaiStockLive: thaiStockLiveQuery.data ?? dashboardQuery.data?.thaiStockLive,
		thaiStockLiveQuery,
		todayBets,
		summary: dashboardQuery.data?.summary,
		wonBetCount: dashboardQuery.data?.summary.wonTicketCount ?? getWonBetCount(todayBets),
	};
}
