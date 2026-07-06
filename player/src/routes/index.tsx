import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { HomePage } from "@/features/home/home-page";

export const Route = createFileRoute("/")({
	component: Index,
});

function Index() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.home">
			<HomePage />
		</AuthenticatedRoute>
	);
}
