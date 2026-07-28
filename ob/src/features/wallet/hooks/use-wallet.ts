import { type InfiniteData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { loadPlayerDashboard, playerDashboardQueryKey, type PlayerDashboard } from "@/lib/player-dashboard";
import { useScreenActivated } from "@/lib/use-screen-activated";
import { usePlayerRealtimeResources } from "@/lib/use-player-realtime";
import {
	cancelWalletRequest,
	createWalletRequest,
	loadWalletLedgerPage,
	loadWalletOverview,
	loadWalletRequestsPage,
	uploadWalletProof,
} from "../api/wallet-api";
import type { WalletProofUploadInput } from "../api/wallet-api";
import type { CreateWalletRequestInput, LedgerEntry, WalletRequest } from "../types/wallet.types";

export const walletQueryKeys = {
	ledger: ["wallet", "ledger"] as const,
	overview: ["wallet", "overview"] as const,
	requests: ["wallet", "requests"] as const,
};

type WalletHistoryPage<T> = {
	hasMore: boolean;
	items: T[];
	nextOffset?: number;
};

const signOutIfUnauthorized = async (error: unknown) => {
	if (error instanceof ApiError && error.status === 401) await authClient.signOut();
	throw error;
};

const fetchWalletOverview = async (dashboardRequest: () => Promise<PlayerDashboard>) => {
	try {
		return await loadWalletOverview(dashboardRequest);
	} catch (error) {
		return signOutIfUnauthorized(error);
	}
};

export const useWalletOverviewQuery = () => {
	const enabled = useScreenActivated();
	const queryClient = useQueryClient();
	return useQuery({
		enabled,
		queryFn: () => fetchWalletOverview(() => queryClient.fetchQuery({
			queryFn: loadPlayerDashboard,
			queryKey: playerDashboardQueryKey,
		})),
		queryKey: walletQueryKeys.overview,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useWalletRequestsHistoryQuery = (requested = true) => {
	const activated = useScreenActivated();
	return useInfiniteQuery<WalletHistoryPage<WalletRequest>, Error, InfiniteData<WalletHistoryPage<WalletRequest>>, typeof walletQueryKeys.requests, number>({
		enabled: activated && requested,
		initialPageParam: 0,
		getNextPageParam: (lastPage) => lastPage.nextOffset,
		queryFn: async ({ pageParam }) => {
			try {
				return await loadWalletRequestsPage(pageParam);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		queryKey: walletQueryKeys.requests,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useWalletLedgerHistoryQuery = (requested = true) => {
	const activated = useScreenActivated();
	return useInfiniteQuery<WalletHistoryPage<LedgerEntry>, Error, InfiniteData<WalletHistoryPage<LedgerEntry>>, typeof walletQueryKeys.ledger, number>({
		enabled: activated && requested,
		initialPageParam: 0,
		getNextPageParam: (lastPage) => lastPage.nextOffset,
		queryFn: async ({ pageParam }) => {
			try {
				return await loadWalletLedgerPage(pageParam);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		queryKey: walletQueryKeys.ledger,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useWalletRealtime = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		void Promise.all([
			queryClient.invalidateQueries({ queryKey: playerDashboardQueryKey }),
			queryClient.invalidateQueries({ queryKey: ["wallet"] }),
		]);
	}, [queryClient]);

	usePlayerRealtimeResources(["ledger", "me", "paymentAccounts", "walletRequests"], refresh);
};

export const useWalletRequestMutations = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: playerDashboardQueryKey }),
			queryClient.invalidateQueries({ queryKey: ["wallet"] }),
		]);
	}, [queryClient]);

	const uploadProof = useMutation({
		mutationFn: async (input: WalletProofUploadInput) => {
			try {
				return await uploadWalletProof(input);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
	});

	const submitRequest = useMutation({
		mutationFn: async (input: CreateWalletRequestInput) => {
			try {
				return await createWalletRequest(input);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		onSuccess: refresh,
	});

	const cancelRequest = useMutation({
		mutationFn: async (requestId: string) => {
			try {
				return await cancelWalletRequest(requestId);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		onSuccess: refresh,
	});

	return { cancelRequest, submitRequest, uploadProof };
};
