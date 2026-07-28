import { playerApiFetch } from "@/lib/api";
import type { Bet } from "../types/tickets.types";

export const ticketsPageSize = 20;

export type TicketPage = {
	hasMore: boolean;
	items: Bet[];
	nextOffset?: number;
};

export const loadTicketsPage = async (offset = 0): Promise<TicketPage> => {
	// Fetch one extra row so the client knows whether a Load older button is real,
	// without an expensive count query on every ticket-history request.
	const rows = await playerApiFetch<Bet[]>(`/player/bets?limit=${ticketsPageSize + 1}&offset=${offset}`);
	const hasMore = rows.length > ticketsPageSize;

	return {
		hasMore,
		items: rows.slice(0, ticketsPageSize),
		nextOffset: hasMore ? offset + ticketsPageSize : undefined,
	};
};

export const cancelTicket = (betId: string) => playerApiFetch(`/player/bets/${betId}/cancel`, { method: "POST" });
