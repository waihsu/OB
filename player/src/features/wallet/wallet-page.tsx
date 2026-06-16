import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequestForm } from "./components/request-form";
import { RequestTable } from "./components/request-table";
import { WalletHero } from "./components/wallet-hero";
import { useWalletPage } from "./hooks/use-wallet-page";
import { getErrorMessage } from "./utils/wallet-formatters";

export function WalletPage() {
	const { player, refreshRequests, requests } = useWalletPage();
	const requestRows = requests.data ?? [];

	return (
		<div className="space-y-4 sm:space-y-5">
			<WalletHero player={player.data} requests={requestRows} />

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="section-eyebrow">Account</div>
					<h2 className="type-title-sm font-semibold">Wallet</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Request deposits or withdrawals and track status clearly.
					</p>
				</div>
				<Button
					className="w-full sm:w-auto"
					onClick={() => void refreshRequests()}
					type="button"
					variant="outline"
				>
					<RefreshCcw className="size-4" />
					<span>Refresh</span>
				</Button>
			</div>

			<RequestForm walletBalance={player.data?.walletBalance ?? 0} />

			{requests.isError ? (
				<div className="text-sm text-destructive">
					{getErrorMessage(requests.error)}
				</div>
			) : null}

			<RequestTable isLoading={requests.isPending} rows={requestRows} />
		</div>
	);
}
