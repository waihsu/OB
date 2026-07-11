import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { CurrentAdminProfile, DrawGameType } from "@/entities/operations/types";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";

export const useBetLimitsPage = () => {
	const queryClient = useQueryClient();
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canManage = profile?.role === "admin";
	const [gameType, setGameType] = useState<DrawGameType>("two_d");
	const betLimit = useQuery({
		queryFn: () => operationsApi.getBetLimit(gameType),
		queryKey: queryKeys.betLimits(gameType),
	});
	const refreshBetLimits = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.betLimits(gameType) });

	return { betLimit, canManage, gameType, refreshBetLimits, setGameType };
};
