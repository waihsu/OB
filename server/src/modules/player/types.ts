export type PlayerRequestMeta = {
	ipAddress?: string | null;
	userAgent?: string | null;
	userId: string;
};

export type PlayerBetFilters = {
	dateFrom?: Date;
	dateTo?: Date;
	drawId?: string;
	limit?: number;
	offset?: number;
	status?: "pending" | "cancelled" | "won" | "lost";
};

export type PlayerDrawFilters = {
	limit?: number;
	offset?: number;
	resultsOnly?: boolean;
};
