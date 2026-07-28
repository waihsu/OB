import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { loadPlayerDashboard, playerDashboardQueryKey } from "@/lib/player-dashboard";
import { useScreenActivated } from "@/lib/use-screen-activated";
import { usePlayerRealtimeResources } from "@/lib/use-player-realtime";
import { loadBettingOverview, placeBetBatch, reviewBetNumbers } from "../api/betting-api";
import type { GameType, PlaceBetBatchInput, ReviewBetNumbersInput } from "../types/betting.types";

export const bettingQueryKeys = {
	overview: (gameType: GameType) => ["betting", "overview", gameType] as const,
};

const signOutIfUnauthorized = async (error: unknown) => {
	if (error instanceof ApiError && error.status === 401) await authClient.signOut();
	throw error;
};

export const useBettingOverviewQuery = (gameType: GameType) => {
	const enabled = useScreenActivated();
	const queryClient = useQueryClient();
	return useQuery({
		enabled,
		queryFn: async () => {
			try {
				return await loadBettingOverview(gameType, () => queryClient.fetchQuery({
					queryFn: loadPlayerDashboard,
					queryKey: playerDashboardQueryKey,
				}));
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		queryKey: bettingQueryKeys.overview(gameType),
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useBettingRealtime = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		void Promise.all([
			queryClient.invalidateQueries({ queryKey: ["betting"] }),
			queryClient.invalidateQueries({ queryKey: playerDashboardQueryKey }),
		]);
	}, [queryClient]);

	usePlayerRealtimeResources(["betLimit", "bets", "draws", "me"], refresh);
};

export const useBettingMutations = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["betting"] }),
			queryClient.invalidateQueries({ queryKey: playerDashboardQueryKey }),
			queryClient.invalidateQueries({ queryKey: ["wallet"] }),
		]);
	}, [queryClient]);

	const reviewNumbers = useMutation({
		mutationFn: async (input: ReviewBetNumbersInput) => {
			try {
				return await reviewBetNumbers(input);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
	});

	const placeBatch = useMutation({
		mutationFn: async (input: PlaceBetBatchInput) => {
			try {
				return await placeBetBatch(input);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		onSuccess: refresh,
	});

	return { placeBatch, reviewNumbers };
};
