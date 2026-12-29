import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { ProfileSecurityPage } from "@/features/profile/profile-security-page";

export const Route = createFileRoute("/profile/security")({
	component: ProfileSecurityRoute,
});

function ProfileSecurityRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.security">
			<ProfileSecurityPage />
		</AuthenticatedRoute>
	);
}
