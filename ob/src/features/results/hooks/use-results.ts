import { type InfiniteData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useScreenActivated } from "@/lib/use-screen-activated";
import { usePlayerRealtimeResources } from "@/lib/use-player-realtime";
import { loadOfficialResultsPage, type ResultsPage } from "../api/results-api";

export const resultsQueryKeys = { list: ["results", "official"] as const };

export const useResultsQuery = () => {
	const enabled = useScreenActivated();
	return useInfiniteQuery<ResultsPage, Error, InfiniteData<ResultsPage>, typeof resultsQueryKeys.list, number>({
		enabled,
		initialPageParam: 0,
		getNextPageParam: (lastPage) => lastPage.nextOffset,
		queryFn: async ({ pageParam }) => {
			try {
				return await loadOfficialResultsPage(pageParam);
			} catch (error) {
				if (error instanceof ApiError && error.status === 401) await authClient.signOut();
				throw error;
			}
		},
		queryKey: resultsQueryKeys.list,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useResultsRealtime = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		void queryClient.invalidateQueries({ queryKey: resultsQueryKeys.list });
	}, [queryClient]);
	usePlayerRealtimeResources(["draws"], refresh);
};
