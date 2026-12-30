import { useState } from "react";
import { useReducedMotion } from "framer-motion";
import { RefreshCcw, WalletCards } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { WalletRequestType } from "@/entities/operations/types";
import { LedgerList } from "./components/ledger-list";
import { RequestForm } from "./components/request-form";
import { RequestTable } from "./components/request-table";
import { WalletHero } from "./components/wallet-hero";
import { useWalletPage } from "./hooks/use-wallet-page";
import { getErrorMessage } from "./utils/wallet-formatters";

export function WalletPage() {
	const { t } = useTranslation();
	const { ledger, player, refreshRequests, requests } = useWalletPage();
	const [requestIntent, setRequestIntent] = useState<{
		sequence: number;
		type: WalletRequestType;
	}>({ sequence: 0, type: "deposit" });
	const reduceMotion = useReducedMotion();
	const requestRows = requests.data ?? [];
	const startRequest = (type: WalletRequestType) => {
		setRequestIntent((current) => ({ type, sequence: current.sequence + 1 }));
		document.getElementById("wallet-request-form")?.scrollIntoView({
			behavior: reduceMotion ? "auto" : "smooth",
			block: "start",
		});
	};

	return (
		<div className="operations-page operations-page-wallet wallet-page">
			<header className="wallet-page-heading">
				<div className="wallet-page-heading-content">
					<div aria-hidden="true" className="wallet-page-heading-icon">
						<WalletCards className="size-5" />
					</div>
					<div className="min-w-0">
						<h1 className="type-title-sm font-semibold">{t("wallet.page.title")}</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("wallet.page.description")}
						</p>
					</div>
				</div>
				<Button
					aria-label={t("wallet.actions.refresh")}
					className="wallet-page-refresh"
					onClick={() => void refreshRequests()}
					size="icon"
					type="button"
					variant="outline"
				>
					<RefreshCcw aria-hidden="true" className="size-4" />
					<span className="sr-only">{t("wallet.actions.refresh")}</span>
				</Button>
			</header>

			<WalletHero
				isLoading={requests.isPending || requests.isError}
				onRequestType={startRequest}
				player={player.data}
				requests={requestRows}
			/>

			<div className="wallet-workspace">
				<section className="wallet-workspace-primary" aria-label={t("wallet.form.title")}>
					<RequestForm requestIntent={requestIntent} walletBalance={player.data?.walletBalance ?? 0} />
				</section>

				<aside className="wallet-workspace-history">
					{requests.isError && requestRows.length > 0 ? (
						<div className="wallet-history-error text-sm text-destructive" role="status">
							{getErrorMessage(requests.error)}
						</div>
					) : null}

					<RequestTable
						error={requests.error}
						isError={requests.isError}
						isLoading={requests.isPending}
						onRetry={() => void refreshRequests()}
						rows={requestRows}
					/>
				</aside>
			</div>

			<LedgerList
				error={ledger.error}
				isError={ledger.isError}
				isLoading={ledger.isPending}
				rows={ledger.data ?? []}
			/>
		</div>
	);
}
