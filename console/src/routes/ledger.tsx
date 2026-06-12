import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { LedgerPage } from "@/features/ledger/ledger-page";

export const Route = createFileRoute("/ledger")({
	component: LedgerRoute,
});

function LedgerRoute() {
	return (
		<AuthenticatedRoute title="Ledger">
			<LedgerPage />
		</AuthenticatedRoute>
	);
}
