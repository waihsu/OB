import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import type { CurrentAdminProfile, DrawStatus } from "@/entities/operations/types";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { DEFAULT_PAGE_SIZE, getPageOffset, getPageRows, hasNextPage } from "@/shared/pagination";
import { displayStatus } from "../utils/draw-status";

export const useDrawsPage = () => {
	const queryClient = useQueryClient();
	const [page, setPage] = useState(0);
	const [statusFilter, setStatusFilter] = useState<DrawStatus | "all">("all");
	const pagedFilters = useMemo(
		() => ({
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
			status: statusFilter === "all" ? undefined : statusFilter,
		}),
		[page, statusFilter],
	);
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canOperate = profile?.role === "admin" || profile?.role === "operator";
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws(pagedFilters),
		queryKey: queryKeys.draws(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(draws.data), [draws.data]);
	const hasNext = hasNextPage(draws.data);
	const openCount = rows.filter((draw) => displayStatus(draw) === "open").length;
	const closedCount = rows.filter((draw) => displayStatus(draw) === "closed").length;
	const reviewCount = rows.filter(
		(draw) => draw.status === "result_pending_review",
	).length;
	const resultedCount = rows.filter((draw) => draw.status === "resulted").length;
	const settledCount = rows.filter((draw) => draw.status === "settled").length;
	const refreshDraws = () => queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
	const updateStatusFilter = (status: DrawStatus | "all") => {
		setPage(0);
		setStatusFilter(status);
	};

	return {
		canOperate,
		closedCount,
		draws,
		hasNext,
		openCount,
		page,
		refreshDraws,
		reviewCount,
		resultedCount,
		rows,
		setPage,
		settledCount,
		statusFilter,
		updateStatusFilter,
	};
};
