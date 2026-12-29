import { useQueryClient } from "@tanstack/react-query";
import type { CurrentAdminProfile } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";

export const useWalletActions = () => {
	const queryClient = useQueryClient();
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canOperate = profile?.role === "admin" || profile?.role === "operator";
	const canManagePaymentAccounts = profile?.role === "admin";

	const refreshWalletData = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.paymentAccounts() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.walletRequests() }),
		]);

	return {
		canManagePaymentAccounts,
		canOperate,
		refreshWalletData,
	};
};
