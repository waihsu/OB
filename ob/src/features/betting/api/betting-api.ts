import { playerApiFetch } from "@/lib/api";
import type {
	BetLimit,
	BetReceipt,
	BettingDashboard,
	BettingOverview,
	Draw,
	GameType,
	NumberLimit,
	PlaceBetBatchInput,
	ReviewBetNumbersInput,
} from "../types/betting.types";

export const loadBettingOverview = async (
	gameType: GameType,
	dashboardRequest: () => Promise<BettingDashboard>,
): Promise<BettingOverview> => {
	const [dashboard, draws, limits] = await Promise.all([
		dashboardRequest(),
		playerApiFetch<Draw[]>("/player/draws?limit=30"),
		playerApiFetch<BetLimit>(`/player/bet-limits/active/${gameType}`),
	]);

	return { dashboard, draws, limits };
};

export const reviewBetNumbers = (input: ReviewBetNumbersInput) =>
	playerApiFetch<NumberLimit[]>("/player/bet-limits/numbers/batch", {
		body: JSON.stringify(input),
		method: "POST",
	});

export const placeBetBatch = (input: PlaceBetBatchInput) =>
	playerApiFetch<BetReceipt>("/player/bets/batch", {
		body: JSON.stringify(input),
		method: "POST",
	});
