import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { operationsApi } from "@/entities/operations/api";
import type { LedgerFilters } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";
import { getLedgerTotals } from "../utils/ledger-totals";

export function useLedgerPage() {
	const queryClient = useQueryClient();
	const [filters, setFilters] = useState<LedgerFilters>({});
	const [page, setPage] = useState(0);
	const pagedFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
		}),
		[filters, page],
	);
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(pagedFilters),
		queryKey: queryKeys.ledger(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(ledger.data), [ledger.data]);
	const totals = useMemo(() => getLedgerTotals(rows), [rows]);

	const updateFilters = (nextFilters: LedgerFilters) => {
		setPage(0);
		setFilters(nextFilters);
	};

	const refreshLedger = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });

	return {
		filters,
		hasNext: hasNextPage(ledger.data),
		ledger,
		page,
		refreshLedger,
		rows,
		setPage,
		totals,
		updateFilters,
	};
}
