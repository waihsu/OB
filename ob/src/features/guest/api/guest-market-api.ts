import { playerApiFetch } from "@/lib/api";

export type GuestMarketSnapshot = {
	live: { date: string; time: string; twod: string } | null;
	marketNotice: { date: string; message: string } | null;
	openMarkets: {
		closeAt: string;
		gameType: "two_d" | "three_d";
		name: string;
		status: "closed" | "open";
	}[];
	recentResults: {
		closeAt: string;
		gameType: "two_d" | "three_d";
		name: string;
		result: string | null;
		settledAt: string | null;
	}[];
};

export const loadGuestMarket = () => playerApiFetch<GuestMarketSnapshot>("/public/market");
