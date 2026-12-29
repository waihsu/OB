import type { bets, ledgerEntries, wallets } from "../../database/schema/domain";

export type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

export type BetWriteResult = {
	bet: typeof bets.$inferSelect;
	ledgerEntry: typeof ledgerEntries.$inferSelect;
	wallet: typeof wallets.$inferSelect;
};

export type PlaceBetInput = {
	amount: number;
	drawId: string;
	idempotencyKey?: string;
	number: string;
	odds?: number;
	userId: string;
};

export type PlaceBetsInput = {
	amount: number;
	drawId: string;
	idempotencyKey?: string;
	numbers: string[];
	odds?: number;
	userId: string;
};

export type BetListFilters = {
	dateFrom?: Date;
	dateTo?: Date;
	drawId?: string;
	status?: "pending" | "cancelled" | "won" | "lost";
	userId?: string;
	limit?: number;
	number?: string;
	offset?: number;
};
