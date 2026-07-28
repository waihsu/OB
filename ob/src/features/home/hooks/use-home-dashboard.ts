import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { loadPlayerDashboard, playerDashboardQueryKey } from "@/lib/player-dashboard";
import { useScreenActivated } from "@/lib/use-screen-activated";
import { usePlayerRealtimeResources } from "@/lib/use-player-realtime";

export const homeQueryKeys = {
	dashboard: playerDashboardQueryKey,
};

export const useHomeDashboardQuery = () => {
	const enabled = useScreenActivated();
	return useQuery({
		enabled,
		queryFn: async () => {
			try {
				return await loadPlayerDashboard();
			} catch (error) {
				if (error instanceof ApiError && error.status === 401) await authClient.signOut();
				throw error;
			}
		},
		queryKey: homeQueryKeys.dashboard,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useHomeRealtime = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		void queryClient.invalidateQueries({ queryKey: homeQueryKeys.dashboard });
	}, [queryClient]);

	usePlayerRealtimeResources(["bets", "draws", "ledger", "me", "walletRequests"], refresh);
};
