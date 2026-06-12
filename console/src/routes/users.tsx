import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { UsersPage } from "@/features/users/users-page";

export const Route = createFileRoute("/users")({
	component: UsersRoute,
});

function UsersRoute() {
	return (
		<AuthenticatedRoute title="Users">
			<UsersPage />
		</AuthenticatedRoute>
	);
}
