import { playerApiFetch } from "@/lib/api";
import type { ResultDraw } from "../types/results.types";

export const resultsPageSize = 20;

export type ResultsPage = {
	hasMore: boolean;
	items: ResultDraw[];
	nextOffset?: number;
};

export const loadOfficialResultsPage = async (offset = 0): Promise<ResultsPage> => {
	const rows = await playerApiFetch<ResultDraw[]>(`/player/draws?resultsOnly=true&limit=${resultsPageSize + 1}&offset=${offset}`);
	const hasMore = rows.length > resultsPageSize;

	return {
		hasMore,
		items: rows.slice(0, resultsPageSize),
		nextOffset: hasMore ? offset + resultsPageSize : undefined,
	};
};
