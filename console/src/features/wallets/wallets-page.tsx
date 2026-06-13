import { PaginationControls } from "@/components/pagination-controls";
import type { LedgerFilters, WalletRequestFilters } from "@/entities/operations/types";
import { LedgerFiltersForm, LedgerTable } from "./components/ledger-section";
import { PaymentAccountsForm } from "./components/payment-accounts-form";
import { WalletAdjustForm } from "./components/wallet-adjust-form";
import { WalletPageHeader } from "./components/wallet-page-header";
import {
	WalletRequestFiltersForm,
	WalletRequestTable,
} from "./components/wallet-request-section";
import { WalletSectionTabs } from "./components/wallet-section-tabs";
import { useWalletsPage } from "./hooks/use-wallets-page";
import { getErrorMessage } from "./utils/wallet-formatters";

export function WalletsPage({
	initialLedgerFilters = {},
	initialRequestFilters,
}: {
	initialLedgerFilters?: LedgerFilters;
	initialRequestFilters?: WalletRequestFilters;
}) {
	const wallets = useWalletsPage({
		initialLedgerFilters,
		initialRequestFilters,
	});

	return (
		<div className="space-y-4">
			<WalletPageHeader
				onRefresh={() => void wallets.refreshWalletData()}
				requestTotals={wallets.requestTotals}
				totals={wallets.totals}
			/>

			<WalletSectionTabs
				activeSection={wallets.activeSection}
				onChange={wallets.setActiveSection}
			/>

			{wallets.activeSection === "accounts" ? (
				<PaymentAccountsForm
					canManage={wallets.canManagePaymentAccounts}
					isLoading={wallets.paymentAccounts.isPending}
					value={wallets.paymentAccounts.data}
				/>
			) : null}

			{wallets.activeSection === "accounts" && wallets.paymentAccounts.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(wallets.paymentAccounts.error)}
				</div>
			) : null}

			{wallets.activeSection === "adjust" ? (
				<WalletAdjustForm
					canOperate={wallets.canOperate}
					onUserSelected={wallets.showLedgerForUser}
				/>
			) : null}

			{wallets.activeSection === "requests" ? (
				<>
					<WalletRequestFiltersForm
						filters={wallets.requestFilters}
						onChange={wallets.updateRequestFilters}
					/>

					{wallets.walletRequests.isError ? (
						<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
							{getErrorMessage(wallets.walletRequests.error)}
						</div>
					) : null}

					<WalletRequestTable
						canOperate={wallets.canOperate}
						isLoading={wallets.walletRequests.isPending}
						onUserSelected={wallets.showLedgerForUser}
						rows={wallets.requestRows}
					/>
					<PaginationControls
						hasNext={wallets.hasNextRequestPage}
						isLoading={wallets.walletRequests.isFetching}
						onPageChange={wallets.setRequestPage}
						page={wallets.requestPage}
					/>
				</>
			) : null}

			{wallets.activeSection === "ledger" ? (
				<>
					<LedgerFiltersForm
						filters={wallets.filters}
						onChange={wallets.updateLedgerFilters}
					/>

					{wallets.ledger.isError ? (
						<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
							{getErrorMessage(wallets.ledger.error)}
						</div>
					) : null}

					<LedgerTable
						isLoading={wallets.ledger.isPending}
						rows={wallets.ledgerRows}
					/>
					<PaginationControls
						hasNext={wallets.hasNextLedgerPage}
						isLoading={wallets.ledger.isFetching}
						onPageChange={wallets.setLedgerPage}
						page={wallets.ledgerPage}
					/>
				</>
			) : null}
		</div>
	);
}
