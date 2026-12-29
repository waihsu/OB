import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { WalletPage } from "@/features/wallet/wallet-page";

export const Route = createFileRoute("/wallet")({
	component: WalletRoute,
});

function WalletRoute() {
	return (
		<AuthenticatedRoute titleKey="pageTitles.wallet">
			<WalletPage />
		</AuthenticatedRoute>
	);
}
