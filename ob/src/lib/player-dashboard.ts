import { playerApiFetch } from "./api";

/** Shared server-authoritative player snapshot used by Home, Bet, and Wallet. */
export type PlayerDashboard = {
	player?: { name?: string; walletBalance?: number | null };
	summary?: { pendingStake?: number; potentialPayout?: number; todayTicketCount?: number };
	thaiStockLive?: { live?: { time?: string; twod?: string } };
	marketStatus?: { holidayName?: string; state: "holiday" | "live" | "pending" | "result_pending" | "weekend" };
};

export const playerDashboardQueryKey = ["player", "dashboard"] as const;

export const loadPlayerDashboard = () => playerApiFetch<PlayerDashboard>("/player/dashboard");
