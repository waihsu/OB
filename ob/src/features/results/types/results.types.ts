export type ResultGameType = "three_d" | "two_d";
export type ResultFilter = "all" | ResultGameType;

export type ResultDraw = {
	closeAt: string;
	gameType: ResultGameType;
	id: string;
	name: string;
	result: string | null;
	settledAt: string | null;
	status: "cancelled" | "closed" | "draft" | "open" | "resulted" | "settled";
	updatedAt: string;
};
