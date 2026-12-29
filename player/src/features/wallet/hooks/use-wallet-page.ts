import { useQuery, useQueryClient } from "@tanstack/react-query";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";

export const useWalletPage = () => {
	const queryClient = useQueryClient();
	const player = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
	});
	const requests = useQuery({
		queryFn: () => operationsApi.listWalletRequests(),
		queryKey: queryKeys.walletRequests(),
	});
	const refreshRequests = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.walletRequests() });

	return { player, refreshRequests, requests };
};
