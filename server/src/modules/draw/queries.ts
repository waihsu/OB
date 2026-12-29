import { desc, eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { draws } from "../../database/schema/domain";

export type DrawListFilters = {
	limit?: number;
	offset?: number;
	status?:
		| "draft"
		| "open"
		| "closed"
		| "result_pending_review"
		| "resulted"
		| "settled"
		| "cancelled";
};

/**
 * Read model for draws. This must stay side-effect free so a GET request never
 * creates, closes, or otherwise changes a market.
 */
export const listDraws = async (filters: DrawListFilters = {}) =>
	db
		.select()
		.from(draws)
		.where(filters.status ? eq(draws.status, filters.status) : undefined)
		.orderBy(desc(draws.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
