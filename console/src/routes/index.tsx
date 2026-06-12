import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { DashboardPage } from "@/features/dashboard/dashboard-page";

export const Route = createFileRoute("/")({
	component: Index,
});

function Index() {
	return (
		<AuthenticatedRoute>
			<DashboardPage />
		</AuthenticatedRoute>
	);
}
