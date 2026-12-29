import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { AboutPage } from "@/features/about/about-page";

export const Route = createFileRoute("/about")({
	component: AboutRoute,
});

function AboutRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.about">
			<AboutPage />
		</AuthenticatedRoute>
	);
}
