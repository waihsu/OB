export const DEFAULT_PAGE_SIZE = 25;

export const getPageOffset = (page: number, pageSize = DEFAULT_PAGE_SIZE) =>
	page * pageSize;

export const getPageRows = <T>(rows: T[] | undefined, pageSize = DEFAULT_PAGE_SIZE) =>
	(rows ?? []).slice(0, pageSize);

export const hasNextPage = <T>(
	rows: T[] | undefined,
	pageSize = DEFAULT_PAGE_SIZE,
) => (rows?.length ?? 0) > pageSize;
