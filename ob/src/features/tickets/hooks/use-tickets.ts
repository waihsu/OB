import { type InfiniteData, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { playerDashboardQueryKey } from "@/lib/player-dashboard";
import { useScreenActivated } from "@/lib/use-screen-activated";
import { usePlayerRealtimeResources } from "@/lib/use-player-realtime";
import { cancelTicket, loadTicketsPage, type TicketPage } from "../api/tickets-api";

export const ticketsQueryKeys = {
	list: ["tickets", "list"] as const,
};

const signOutIfUnauthorized = async (error: unknown) => {
	if (error instanceof ApiError && error.status === 401) await authClient.signOut();
	throw error;
};

export const useTicketsQuery = () => {
	const enabled = useScreenActivated();
	return useInfiniteQuery<TicketPage, Error, InfiniteData<TicketPage>, typeof ticketsQueryKeys.list, number>({
		enabled,
		initialPageParam: 0,
		getNextPageParam: (lastPage) => lastPage.nextOffset,
		queryFn: async ({ pageParam }) => {
			try {
				return await loadTicketsPage(pageParam);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		queryKey: ticketsQueryKeys.list,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useTicketsRealtime = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		void queryClient.invalidateQueries({ queryKey: ticketsQueryKeys.list });
	}, [queryClient]);

	usePlayerRealtimeResources(["bets", "ledger"], refresh);
};

export const useCancelTicketMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (betId: string) => {
			try {
				return await cancelTicket(betId);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ticketsQueryKeys.list }),
				queryClient.invalidateQueries({ queryKey: ["betting"] }),
				queryClient.invalidateQueries({ queryKey: playerDashboardQueryKey }),
				queryClient.invalidateQueries({ queryKey: ["wallet"] }),
			]);
		},
	});
};
