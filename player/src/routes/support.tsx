import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { SupportPage } from "@/features/support/support-page";

export const Route = createFileRoute("/support")({
	component: SupportRoute,
});

function SupportRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.support">
			<SupportPage />
		</AuthenticatedRoute>
	);
}
