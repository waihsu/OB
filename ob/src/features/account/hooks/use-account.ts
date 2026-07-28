import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { playerDashboardQueryKey } from "@/lib/player-dashboard";
import { useScreenActivated } from "@/lib/use-screen-activated";
import { loadAccountOverview, revokeOtherPlayerSessions, updatePlayerName, updatePlayerPassword } from "../api/account-api";
import type { ChangePasswordInput } from "../types/account.types";

export const accountQueryKeys = { overview: ["account", "overview"] as const };

const signOutIfUnauthorized = async (error: unknown) => {
	if (error instanceof ApiError && error.status === 401) await authClient.signOut();
	throw error;
};

export const useAccountOverviewQuery = () => {
	const enabled = useScreenActivated();
	return useQuery({
		enabled,
		queryFn: async () => {
			try {
				return await loadAccountOverview();
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		queryKey: accountQueryKeys.overview,
		retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
	});
};

export const useAccountMutations = () => {
	const queryClient = useQueryClient();
	const refresh = () => Promise.all([
		queryClient.invalidateQueries({ queryKey: accountQueryKeys.overview }),
		queryClient.invalidateQueries({ queryKey: playerDashboardQueryKey }),
	]);
	const updateName = useMutation({
		mutationFn: async (name: string) => {
			try { return await updatePlayerName(name); } catch (error) { return signOutIfUnauthorized(error); }
		},
		onSuccess: refresh,
	});
	const changePassword = useMutation({
		mutationFn: async (input: ChangePasswordInput) => {
			try { return await updatePlayerPassword(input); } catch (error) { return signOutIfUnauthorized(error); }
		},
	});
	const revokeOtherSessions = useMutation({
		mutationFn: async () => {
			try { return await revokeOtherPlayerSessions(); } catch (error) { return signOutIfUnauthorized(error); }
		},
		onSuccess: refresh,
	});
	return { changePassword, revokeOtherSessions, updateName };
};
