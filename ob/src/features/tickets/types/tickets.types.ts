export type BetStatus = "cancelled" | "lost" | "pending" | "won";
export type TicketFilter = "all" | BetStatus;

export type Bet = {
	amount: number;
	createdAt: string;
	id: string;
	number: string;
	payout: number;
	status: BetStatus;
};
