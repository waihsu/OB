import type { DrawGameType } from "@/entities/operations/types";

export type BetPlacementReceipt = {
	balance: number;
	drawGameType: DrawGameType;
	drawName: string;
	id: string;
	numbers: string[];
	ticketCount: number;
	totalStake: number;
};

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
	| "error"
	| "empty"
	| "invalid"
	| "ready"
	| "stale"
	| "valid";

export type BetSlipRejectedNumber = {
	number: string;
	reason: string;
};
