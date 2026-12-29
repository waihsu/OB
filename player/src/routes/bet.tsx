import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { BetPage } from "@/features/bets/bet-page";
import type { DrawGameType } from "@/entities/operations/types";

type BetSearch = {
	amount?: number;
	drawId?: string;
	gameType?: DrawGameType;
	number?: string;
};

const betSearchValidator = (search: Record<string, unknown>) => {
	const result: BetSearch = {};

	if (typeof search.amount === "number" && Number.isFinite(search.amount)) {
		result.amount = search.amount;
	}

	if (typeof search.drawId === "string") {
		result.drawId = search.drawId;
	}

	if (search.gameType === "two_d" || search.gameType === "three_d") {
		result.gameType = search.gameType;
	}

	if (typeof search.number === "string") {
		result.number = search.number;
	}

	return result;
};

export const Route = createFileRoute("/bet")({
	component: BetRoute,
	validateSearch: betSearchValidator,
});

function BetRoute() {
	const search = Route.useSearch();

	return (
		<AuthenticatedRoute titleKey="pageTitles.bet">
			<BetPage initialSelection={search} />
		</AuthenticatedRoute>
	);
}
