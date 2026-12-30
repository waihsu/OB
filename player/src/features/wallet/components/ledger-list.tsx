import { Loader2, WalletCards } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { LedgerEntry } from "@/entities/operations/types";
import { formatAmount, formatDateTime, getErrorMessage } from "../utils/wallet-formatters";

export function LedgerList({
	error,
	isError,
	isLoading,
	rows,
}: {
	error: unknown;
	isError: boolean;
	isLoading: boolean;
	rows: LedgerEntry[];
}) {
	const { i18n, t } = useTranslation();

	return (
		<section aria-labelledby="wallet-ledger-title" className="premium-card wallet-ledger">
			<header className="wallet-ledger-header">
				<div>
					<h2 id="wallet-ledger-title">{t("wallet.ledger.title")}</h2>
					<p>{t("wallet.ledger.description")}</p>
				</div>
				{!isLoading && !isError ? (
					<span className="wallet-ledger-count numeric">{rows.length}</span>
				) : null}
			</header>
			{isLoading ? (
				<div aria-live="polite" className="wallet-ledger-state" role="status">
					<Loader2 aria-hidden="true" className="size-4 animate-spin" />
					<span>{t("wallet.ledger.loading")}</span>
				</div>
			) : isError ? (
				<div className="wallet-ledger-state text-destructive" role="alert">
					{getErrorMessage(error)}
				</div>
			) : rows.length === 0 ? (
				<div className="wallet-ledger-state">
					<WalletCards aria-hidden="true" className="size-5" />
					<span>{t("wallet.ledger.empty")}</span>
				</div>
			) : (
				<ul className="wallet-ledger-list">
					{rows.map((entry) => (
						<li className="wallet-ledger-row" key={entry.id}>
							<div className="min-w-0">
								<strong>{t(`wallet.ledger.type.${entry.type}`, { defaultValue: entry.type })}</strong>
								<time className="wallet-ledger-date" dateTime={entry.createdAt}>
									{formatDateTime(entry.createdAt, i18n.resolvedLanguage ?? i18n.language)}
								</time>
								<div className="wallet-ledger-reference">{t("wallet.ledger.reference", { id: entry.referenceId })}</div>
							</div>
							<div className="wallet-ledger-amounts">
								<strong className="numeric">{formatAmount(entry.amount)}</strong>
								<span>{t("wallet.ledger.balanceAfter", { amount: formatAmount(entry.balanceAfter) })}</span>
							</div>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
