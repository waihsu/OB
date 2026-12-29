import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { DrawsPage } from "@/features/draws/draws-page";

export const Route = createFileRoute("/draws")({
	component: DrawsRoute,
});

function DrawsRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.results">
			<DrawsPage />
		</AuthenticatedRoute>
	);
}
