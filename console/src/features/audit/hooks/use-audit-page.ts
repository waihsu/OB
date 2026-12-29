import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { operationsApi } from "@/entities/operations/api";
import type { AuditFilters } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

export function useAuditPage() {
	const queryClient = useQueryClient();
	const [filters, setFilters] = useState<AuditFilters>({});
	const [page, setPage] = useState(0);
	const pagedFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
		}),
		[filters, page],
	);
	const audit = useQuery({
		queryFn: () => operationsApi.listAudit(pagedFilters),
		queryKey: queryKeys.audit(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(audit.data), [audit.data]);
	const summary = useMemo(() => {
		const actors = new Set(rows.map((row) => row.actorUserId).filter(Boolean));
		const entities = new Set(rows.map((row) => row.entityType));

		return {
			actors: actors.size,
			entities: entities.size,
			rows: rows.length,
		};
	}, [rows]);

	const updateFilters = (nextFilters: AuditFilters) => {
		setPage(0);
		setFilters(nextFilters);
	};

	const refreshAudit = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.audit() });

	return {
		audit,
		filters,
		hasNext: hasNextPage(audit.data),
		page,
		refreshAudit,
		rows,
		setPage,
		summary,
		updateFilters,
	};
}
