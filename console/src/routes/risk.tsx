import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { RiskPage } from "@/features/risk/risk-page";

export const Route = createFileRoute("/risk")({
	component: RiskRoute,
});

function RiskRoute() {
	return (
		<AuthenticatedRoute title="Risk">
			<RiskPage />
		</AuthenticatedRoute>
	);
}
