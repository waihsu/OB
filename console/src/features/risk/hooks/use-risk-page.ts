import { useQueries, useQueryClient } from "@tanstack/react-query";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import {
	getHighValueBets,
	getLargeWithdrawals,
	getRepeatedReferences,
	getRepeatedUsers,
} from "../utils/risk-signals";

export function useRiskPage() {
	const queryClient = useQueryClient();
	const [betsQuery, walletRequestsQuery] = useQueries({
		queries: [
			{
				queryFn: () => operationsApi.listBets({ limit: 100, status: "pending" }),
				queryKey: queryKeys.bets({ limit: 100, status: "pending" }),
			},
			{
				queryFn: () =>
					operationsApi.listWalletRequests({ limit: 100, status: "pending" }),
				queryKey: queryKeys.walletRequests({ limit: 100, status: "pending" }),
			},
		],
	});
	const bets = betsQuery.data ?? [];
	const walletRequests = walletRequestsQuery.data ?? [];
	const highValueBets = getHighValueBets(bets);
	const largeWithdrawals = getLargeWithdrawals(walletRequests);
	const repeatedReferences = getRepeatedReferences(walletRequests);
	const repeatedUsers = getRepeatedUsers(walletRequests);
	const riskCount =
		highValueBets.length +
		largeWithdrawals.length +
		repeatedReferences.length +
		repeatedUsers.length;

	const refreshRisk = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
			queryClient.invalidateQueries({
				queryKey: queryKeys.walletRequests(),
			}),
		]);

	return {
		betsQuery,
		highValueBets,
		largeWithdrawals,
		repeatedReferences,
		repeatedUsers,
		refreshRisk,
		riskCount,
		walletRequestsQuery,
	};
}
