import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "../../database/postgres";
import { bets } from "../../database/schema/domain";
import type { BetListFilters } from "./types";

export const listBets = async (filters: BetListFilters) => {
	const conditions = [
		filters.dateFrom ? gte(bets.createdAt, filters.dateFrom) : undefined,
		filters.dateTo ? lte(bets.createdAt, filters.dateTo) : undefined,
		filters.drawId ? eq(bets.drawId, filters.drawId) : undefined,
		filters.number ? eq(bets.number, filters.number) : undefined,
		filters.userId ? eq(bets.userId, filters.userId) : undefined,
		filters.status ? eq(bets.status, filters.status) : undefined,
	].filter(Boolean);

	return db
		.select()
		.from(bets)
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(bets.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};
