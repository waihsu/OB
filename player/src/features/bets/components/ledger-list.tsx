import { Loader2, WalletCards } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { LedgerEntry } from "@/entities/operations/types";
import {
	formatAmount,
	formatDateTime,
	getErrorMessage,
} from "../utils/bet-formatters";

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
		<section className="premium-card overflow-hidden">
			<div className="border-b border-white/10 px-4 py-3 text-sm font-semibold">
				{t("bets.ledger.title")}
			</div>
			{isLoading ? (
				<div className="ledger-state">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("bets.ledger.loading")}</span>
				</div>
			) : isError ? (
				<div className="ledger-state text-destructive">
					{getErrorMessage(error)}
				</div>
			) : rows.length === 0 ? (
				<div className="ledger-empty">
					<WalletCards className="size-6" />
					<span>{t("bets.ledger.empty")}</span>
				</div>
			) : (
				<div className="grid gap-3 p-3 sm:p-4">
					{rows.map((entry) => (
						<div
							className="premium-panel ledger-row"
							key={entry.id}
						>
							<div className="min-w-0">
								<div className="font-medium">
									{t(`bets.ledger.type.${entry.type}`, { defaultValue: entry.type })}
								</div>
								<div className="mt-1 text-sm text-muted-foreground">
									{formatDateTime(entry.createdAt, i18n.resolvedLanguage ?? i18n.language)}
								</div>
								<div className="mt-1 break-all text-xs text-muted-foreground">
									{entry.referenceId}
								</div>
							</div>
							<div className="shrink-0 text-right">
								<div className="numeric font-semibold">
									{formatAmount(entry.amount)}
								</div>
								<div className="mt-1 text-sm text-muted-foreground">
									{formatAmount(entry.balanceAfter)}
								</div>
							</div>
						</div>
					))}
				</div>
			)}
		</section>
	);
}
