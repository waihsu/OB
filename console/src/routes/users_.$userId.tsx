import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { UserDetailPage } from "@/features/users/user-detail-page";

export const Route = createFileRoute("/users_/$userId")({
	component: UserDetailRoute,
});

function UserDetailRoute() {
	const { userId } = Route.useParams();

	return (
		<AuthenticatedRoute title="User Detail">
			<UserDetailPage userId={userId} />
		</AuthenticatedRoute>
	);
}
