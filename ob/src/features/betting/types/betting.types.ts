export type GameType = "three_d" | "two_d";

export type Draw = {
	closeAt: string;
	gameType: GameType;
	id: string;
	name: string;
	openAt: string;
	status: string;
};

export type BettingDashboard = { player?: { walletBalance?: number | null } };

export type BetLimit = {
	defaultOdds: number;
	maxBet: number;
	minBet: number;
	perNumberCap: number;
};

export type NumberLimit = {
	effectiveMaxBet?: number;
	isBlocked: boolean;
	number: string;
	remainingStake?: number;
};

export type BetReceipt = {
	entries: { bet: { id: string; number: string } }[];
	wallet: { balance: number };
};

export type BettingOverview = {
	dashboard: BettingDashboard;
	draws: Draw[];
	limits: BetLimit;
};

export type ReviewBetNumbersInput = { drawId: string; numbers: string[] };

export type PlaceBetBatchInput = {
	amount: number;
	drawId: string;
	idempotencyKey: string;
	numbers: string[];
};
