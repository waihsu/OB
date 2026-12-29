import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { operationsApi } from "@/entities/operations/api";
import type {
	CurrentAdminProfile,
	UserFilters,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

export function useUsersPage() {
	const queryClient = useQueryClient();
	const [filters, setFilters] = useState<UserFilters>({});
	const [page, setPage] = useState(0);
	const pagedFilters = {
		...filters,
		limit: DEFAULT_PAGE_SIZE + 1,
		offset: getPageOffset(page),
	};
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canManage = profile?.role === "admin";
	const users = useQuery({
		queryFn: () => operationsApi.listUsers(pagedFilters),
		queryKey: queryKeys.users(pagedFilters),
	});
	const rows = getPageRows(users.data);
	const visibleUserCount = rows.length;
	const adminCount = rows.filter((row) => row.role === "admin").length;
	const activeConsoleCount = rows.filter((row) => row.status === "active").length;
	const verifiedEmailCount = rows.filter((row) => row.emailVerified).length;

	const updateFilters = (nextFilters: UserFilters) => {
		setPage(0);
		setFilters(nextFilters);
	};

	const refreshUsers = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.users() });

	return {
		activeConsoleCount,
		adminCount,
		canManage,
		filters,
		hasNext: hasNextPage(users.data),
		page,
		refreshUsers,
		rows,
		setPage,
		visibleUserCount,
		updateFilters,
		users,
		verifiedEmailCount,
	};
}
