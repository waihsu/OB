import { useQueryClient } from "@tanstack/react-query";
import type { CurrentAdminProfile } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";

export const useBetActions = () => {
	const queryClient = useQueryClient();
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canOperate = profile?.role === "admin" || profile?.role === "operator";
	const refreshBetData = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.draws() }),
		]);

	return { canOperate, refreshBetData };
};
