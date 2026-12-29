import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { BetsPage } from "@/features/bets/bets-page";

export const Route = createFileRoute("/bets")({
	component: BetsRoute,
});

function BetsRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.bets">
			<BetsPage />
		</AuthenticatedRoute>
	);
}
