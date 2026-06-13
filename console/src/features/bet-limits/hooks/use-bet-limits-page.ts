import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CurrentAdminProfile } from "@/entities/operations/types";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";

export const useBetLimitsPage = () => {
	const queryClient = useQueryClient();
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canManage = profile?.role === "admin";
	const betLimit = useQuery({
		queryFn: operationsApi.getBetLimit,
		queryKey: queryKeys.betLimits(),
	});
	const refreshBetLimits = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.betLimits() });

	return { betLimit, canManage, refreshBetLimits };
};
