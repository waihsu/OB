import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { BetPage } from "@/features/bets/bet-page";

export const Route = createFileRoute("/bet")({
	component: BetRoute,
});

function BetRoute() {
	return (
		<AuthenticatedRoute title="Bet Workstation">
			<BetPage />
		</AuthenticatedRoute>
	);
}
