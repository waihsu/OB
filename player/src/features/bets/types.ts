export type SelectedNumberLimitInfo = {
	effectiveMaxBet: number;
	effectivePerNumberCap: number;
	isBlocked: boolean;
	isCustom: boolean;
	isLoading: boolean;
	number: string;
	pendingStake: number;
	remainingStake: number;
};

export type BetSlipReviewStatus =
	| "checking"
	| "empty"
	| "invalid"
	| "ready"
	| "stale"
	| "valid";

export type BetSlipRejectedNumber = {
	number: string;
	reason: string;
};
