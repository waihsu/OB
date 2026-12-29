import { useEffect, useMemo, useState } from "react";
import type { BetFilters } from "@/entities/operations/types";
import { DEFAULT_PAGE_SIZE, getPageOffset } from "@/shared/pagination";

export const useBetFilters = (initialFilters: BetFilters = {}) => {
	const initialDrawId = initialFilters.drawId;
	const initialStatus = initialFilters.status;
	const initialNumber = initialFilters.number;
	const initialUserId = initialFilters.userId;
	const [filters, setFilters] = useState<BetFilters>(initialFilters);
	const [page, setPage] = useState(0);

	useEffect(() => {
		setPage(0);
		setFilters({
			drawId: initialDrawId,
			number: initialNumber,
			status: initialStatus,
			userId: initialUserId,
		});
	}, [initialDrawId, initialStatus, initialNumber, initialUserId]);

	const pagedFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
		}),
		[filters, page],
	);

	const updateFilters = (nextFilters: BetFilters) => {
		setPage(0);
		setFilters(nextFilters);
	};

	return { filters, page, pagedFilters, setFilters, setPage, updateFilters };
};
