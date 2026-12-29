import { useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import type { DetailTab } from "../types";

export function useUserDetailPage(userId: string) {
	const [userQuery, betsQuery, ledgerQuery, requestsQuery] = useQueries({
		queries: [
			{
				queryFn: () => operationsApi.getUser(userId),
				queryKey: queryKeys.user(userId),
			},
			{
				queryFn: () => operationsApi.listBets({ limit: 8, userId }),
				queryKey: queryKeys.bets({ limit: 8, userId }),
			},
			{
				queryFn: () => operationsApi.listLedger({ limit: 8, userId }),
				queryKey: queryKeys.ledger({ limit: 8, userId }),
			},
			{
				queryFn: () => operationsApi.listWalletRequests({ limit: 8, userId }),
				queryKey: queryKeys.walletRequests({ limit: 8, userId }),
			},
		],
	});
	const [activeTab, setActiveTab] = useState<DetailTab>("Overview");
	const user = userQuery.data;
	const bets = betsQuery.data ?? [];
	const ledger = ledgerQuery.data ?? [];
	const requests = requestsQuery.data ?? [];
	const totalStake = bets.reduce((total, bet) => total + bet.amount, 0);
	const ledgerDelta = ledger.reduce((total, entry) => total + entry.amount, 0);
	const pendingRequests = requests.filter(
		(request) => request.status === "pending",
	);

	return {
		activeTab,
		bets,
		betsQuery,
		ledger,
		ledgerDelta,
		ledgerQuery,
		pendingRequests,
		requests,
		requestsQuery,
		setActiveTab,
		totalStake,
		user,
		userQuery,
	};
}
