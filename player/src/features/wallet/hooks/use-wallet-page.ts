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
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(),
		queryKey: queryKeys.ledger(),
	});
	const refreshRequests = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.walletRequests() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
		]);

	return { ledger, player, refreshRequests, requests };
};
