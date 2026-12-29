import {
	ArrowDownRight,
	ArrowUpRight,
	Banknote,
	RefreshCcw,
	Settings2,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { WalletMetricCard, WalletQueueNotice } from "./wallet-summary";
import { formatAmount } from "../utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function WalletPageHeader({
	onRefresh,
	requestTotals,
	totals,
}: {
	onRefresh: () => void;
	requestTotals: {
		pendingDepositAmount: number;
		pendingDeposits: number;
		pendingWithdrawalAmount: number;
		pendingWithdrawals: number;
	};
	totals: {
		credits: number;
		debits: number;
		rows: number;
	};
}) {
	const { t } = useAdminI18n();
	return (
		<section className="ops-card overflow-hidden">
			<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<h2 className="ops-title mt-1 font-semibold">{t("Wallet management")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("Credit, debit, reconcile requests, and review ledger activity.")}
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button onClick={onRefresh} type="button" variant="outline">
						<RefreshCcw className="size-4" />
						<span>{t("Refresh")}</span>
					</Button>
					<Button asChild variant="outline">
						<Link to="/settings">
							<Settings2 aria-hidden="true" className="size-4" />
							<span>{t("Payment setup")}</span>
						</Link>
					</Button>
				</div>
			</div>
			<WalletQueueNotice
				pendingDeposits={requestTotals.pendingDeposits}
				pendingWithdrawals={requestTotals.pendingWithdrawals}
			/>
			<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-5">
				<WalletMetricCard
					detail={t("Current ledger page")}
					icon={WalletCards}
					label={t("Ledger rows")}
					value={String(totals.rows)}
				/>
				<WalletMetricCard
					detail={t("Visible positive moves")}
					icon={ArrowUpRight}
					label={t("Visible credits")}
					tone="success"
					value={formatAmount(totals.credits)}
				/>
				<WalletMetricCard
					detail={t("Visible negative moves")}
					icon={ArrowDownRight}
					label={t("Visible debits")}
					tone={totals.debits > 0 ? "danger" : "neutral"}
					value={formatAmount(totals.debits)}
				/>
				<WalletMetricCard
					detail={formatAmount(requestTotals.pendingDepositAmount)}
					icon={Banknote}
					label={t("Pending deposits")}
					tone={requestTotals.pendingDeposits > 0 ? "warning" : "neutral"}
					value={String(requestTotals.pendingDeposits)}
				/>
				<WalletMetricCard
					detail={formatAmount(requestTotals.pendingWithdrawalAmount)}
					icon={WalletCards}
					label={t("Pending withdrawals")}
					tone={requestTotals.pendingWithdrawals > 0 ? "warning" : "neutral"}
					value={String(requestTotals.pendingWithdrawals)}
				/>
			</div>
		</section>
	);
}
