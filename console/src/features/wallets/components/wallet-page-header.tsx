import {
	ArrowDownRight,
	ArrowUpRight,
	Banknote,
	RefreshCcw,
	WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WalletMetricCard, WalletSummaryStrip } from "./wallet-summary";
import { formatAmount } from "../utils/wallet-formatters";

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
	return (
		<section className="ops-card overflow-hidden">
			<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">Wallet operations</div>
					<h2 className="ops-title mt-1 font-semibold">Wallet management</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Credit, debit, reconcile requests, and review ledger activity.
					</p>
				</div>
				<Button onClick={onRefresh} type="button" variant="outline">
					<RefreshCcw className="size-4" />
					<span>Refresh</span>
				</Button>
			</div>
			<WalletSummaryStrip
				credits={totals.credits}
				debits={totals.debits}
				pendingDeposits={requestTotals.pendingDeposits}
				pendingWithdrawals={requestTotals.pendingWithdrawals}
			/>
			<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-5">
				<WalletMetricCard
					detail="Current ledger page"
					icon={WalletCards}
					label="Ledger rows"
					value={String(totals.rows)}
				/>
				<WalletMetricCard
					detail="Visible positive moves"
					icon={ArrowUpRight}
					label="Visible credits"
					tone="success"
					value={formatAmount(totals.credits)}
				/>
				<WalletMetricCard
					detail="Visible negative moves"
					icon={ArrowDownRight}
					label="Visible debits"
					tone={totals.debits > 0 ? "danger" : "neutral"}
					value={formatAmount(totals.debits)}
				/>
				<WalletMetricCard
					detail={formatAmount(requestTotals.pendingDepositAmount)}
					icon={Banknote}
					label="Pending deposits"
					tone={requestTotals.pendingDeposits > 0 ? "warning" : "neutral"}
					value={String(requestTotals.pendingDeposits)}
				/>
				<WalletMetricCard
					detail={formatAmount(requestTotals.pendingWithdrawalAmount)}
					icon={WalletCards}
					label="Pending withdrawals"
					tone={requestTotals.pendingWithdrawals > 0 ? "warning" : "neutral"}
					value={String(requestTotals.pendingWithdrawals)}
				/>
			</div>
		</section>
	);
}
