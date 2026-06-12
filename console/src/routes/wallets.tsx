import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { WalletsPage } from "@/features/wallets/wallets-page";
import type {
	WalletRequestStatus,
	WalletRequestType,
} from "@/entities/operations/types";

const walletRequestStatuses = [
	"approved",
	"cancelled",
	"pending",
	"rejected",
] as const;
const walletRequestTypes = ["deposit", "withdrawal"] as const;

export const Route = createFileRoute("/wallets")({
	component: WalletsRoute,
	validateSearch: (
		search,
	): {
		paymentReference?: string;
		requestStatus?: WalletRequestStatus;
		requestType?: WalletRequestType;
		userId?: string;
	} => ({
		paymentReference:
			typeof search.paymentReference === "string"
				? search.paymentReference
				: undefined,
		requestStatus: walletRequestStatuses.includes(
			search.requestStatus as WalletRequestStatus,
		)
			? (search.requestStatus as WalletRequestStatus)
			: undefined,
		requestType: walletRequestTypes.includes(
			search.requestType as WalletRequestType,
		)
			? (search.requestType as WalletRequestType)
			: undefined,
		userId: typeof search.userId === "string" ? search.userId : undefined,
	}),
});

function WalletsRoute() {
	const search = Route.useSearch();

	return (
		<AuthenticatedRoute title="Wallets">
			<WalletsPage
				initialRequestFilters={{
					paymentReference: search.paymentReference,
					status: search.requestStatus,
					type: search.requestType,
					userId: search.userId,
				}}
				initialLedgerFilters={{ userId: search.userId }}
			/>
		</AuthenticatedRoute>
	);
}
