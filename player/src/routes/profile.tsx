import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { ProfilePage } from "@/features/profile/profile-page";

export const Route = createFileRoute("/profile")({
	component: ProfileRoute,
});

function ProfileRoute() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });

	if (pathname !== "/profile") {
		return <Outlet />;
	}

	return (
		<AuthenticatedRoute titleKey="pageTitles.profile">
			<ProfilePage />
		</AuthenticatedRoute>
	);
}
