import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { ProfileDetailsPage } from "@/features/profile/profile-details-page";

export const Route = createFileRoute("/profile/details")({
	component: ProfileDetailsRoute,
});

function ProfileDetailsRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.profileDetails">
			<ProfileDetailsPage />
		</AuthenticatedRoute>
	);
}
