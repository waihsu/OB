import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { operationsApi } from "@/entities/operations/api";
import type {
	LedgerFilters,
	WalletRequestFilters,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getPageRows, hasNextPage } from "@/shared/pagination";
import { useWalletActions } from "./use-wallet-actions";
import { useWalletFilters } from "./use-wallet-filters";
import { getLedgerTotals, getRequestTotals } from "../utils/wallet-totals";

export function useWalletsPage({
	initialLedgerFilters,
	initialRequestFilters,
}: {
	initialLedgerFilters: LedgerFilters;
	initialRequestFilters?: WalletRequestFilters;
}) {
	const actions = useWalletActions();
	const filters = useWalletFilters({
		initialLedgerFilters,
		initialRequestFilters,
	});
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(filters.pagedLedgerFilters),
		queryKey: queryKeys.ledger(filters.pagedLedgerFilters),
	});
	const paymentAccounts = useQuery({
		queryFn: operationsApi.getPaymentAccounts,
		queryKey: queryKeys.paymentAccounts(),
	});
	const walletRequests = useQuery({
		queryFn: () =>
			operationsApi.listWalletRequests(filters.pagedRequestFilters),
		queryKey: queryKeys.walletRequests(filters.pagedRequestFilters),
	});
	const ledgerRows = useMemo(() => getPageRows(ledger.data), [ledger.data]);
	const requestRows = useMemo(
		() => getPageRows(walletRequests.data),
		[walletRequests.data],
	);

	return {
		...actions,
		...filters,
		hasNextLedgerPage: hasNextPage(ledger.data),
		hasNextRequestPage: hasNextPage(walletRequests.data),
		ledger,
		ledgerRows,
		paymentAccounts,
		requestRows,
		requestTotals: getRequestTotals(requestRows),
		totals: getLedgerTotals(ledgerRows),
		walletRequests,
	};
}
