import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { BetLimitsPage } from "@/features/bet-limits/bet-limits-page";

export const Route = createFileRoute("/bet-limits")({
	component: BetLimitsRoute,
});

function BetLimitsRoute() {
	return (
		<AuthenticatedRoute title="Limits">
			<BetLimitsPage />
		</AuthenticatedRoute>
	);
}
