import { RefreshCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { RequestForm } from "./components/request-form";
import { RequestTable } from "./components/request-table";
import { WalletHero } from "./components/wallet-hero";
import { useWalletPage } from "./hooks/use-wallet-page";
import { getErrorMessage } from "./utils/wallet-formatters";

export function WalletPage() {
	const { t } = useTranslation();
	const { player, refreshRequests, requests } = useWalletPage();
	const requestRows = requests.data ?? [];

	return (
		<div className="operations-page operations-page-wallet space-y-3 sm:space-y-4">
			<WalletHero player={player.data} requests={requestRows} />

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="section-eyebrow">{t("wallet.page.account")}</div>
					<h2 className="type-title-sm font-semibold">{t("wallet.page.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("wallet.page.description")}
					</p>
				</div>
				<Button
					className="w-full sm:w-auto"
					onClick={() => void refreshRequests()}
					type="button"
					variant="outline"
				>
					<RefreshCcw className="size-4" />
					<span>{t("wallet.actions.refresh")}</span>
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
