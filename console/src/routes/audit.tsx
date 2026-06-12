import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { AuditPage } from "@/features/audit/audit-page";

export const Route = createFileRoute("/audit")({
	component: AuditRoute,
});

function AuditRoute() {
	return (
		<AuthenticatedRoute title="Audit">
			<AuditPage />
		</AuthenticatedRoute>
	);
}
