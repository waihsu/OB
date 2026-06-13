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
