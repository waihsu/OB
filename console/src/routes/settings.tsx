import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { SettingsPage } from "@/features/settings/settings-page";

export const Route = createFileRoute("/settings")({
	component: SettingsRoute,
});

function SettingsRoute() {
	return (
		<AuthenticatedRoute title="Settings">
			<SettingsPage />
		</AuthenticatedRoute>
	);
}
