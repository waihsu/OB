import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { ProfilePage } from "@/features/profile/profile-page";

export const Route = createFileRoute("/profile")({
	component: ProfileRoute,
});

function ProfileRoute() {
	return (
		<AuthenticatedRoute title="Profile">
			<ProfilePage />
		</AuthenticatedRoute>
	);
}
