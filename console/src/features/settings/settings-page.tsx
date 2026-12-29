import { ArrowUpRight, CircleDollarSign, Clock3, Languages, ShieldCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PaymentAccountsForm } from "@/features/wallets/components/payment-accounts-form";
import { WalletTransactionLimitsForm } from "@/features/wallets/components/wallet-transaction-limits-form";
import { operationsApi } from "@/entities/operations/api";
import type { CurrentAdminProfile } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage } from "@/features/wallets/utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

const defaultSummary = [
	{ icon: CircleDollarSign, label: "Currency", value: "MMK" },
	{ icon: Clock3, label: "Shop timezone", value: "Asia/Yangon" },
	{ icon: Languages, label: "Player language", value: "Myanmar · English" },
];

export function SettingsPage() {
	const { t } = useAdminI18n();
	const queryClient = useQueryClient();
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canManage = profile?.role === "admin";
	const paymentAccounts = useQuery({
		queryFn: operationsApi.getPaymentAccounts,
		queryKey: queryKeys.paymentAccounts(),
	});
	const walletLimits = useQuery({
		queryFn: operationsApi.getWalletTransactionLimits,
		queryKey: queryKeys.walletTransactionLimits(),
	});

	return (
		<div className="space-y-6">
			<section className="ops-card overflow-hidden">
				<div className="border-b border-border px-5 py-5 sm:px-6">
					<div className="ops-eyebrow">{t("Shop control")}</div>
					<h2 className="ops-title mt-1 font-semibold">{t("Store settings")}</h2>
					<p className="mt-1 max-w-3xl text-sm text-muted-foreground">
						{t("Set the payment accounts players use and the shop’s money movement guardrails. Changes are recorded in the audit log.")}
					</p>
				</div>
				<div className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
					{defaultSummary.map(({ icon: Icon, label, value }) => (
						<div className="flex items-center gap-3 px-5 py-4" key={label}>
							<span className="flex size-10 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground"><Icon aria-hidden="true" className="size-[17px]" strokeWidth={1.8} /></span>
							<div><div className="text-xs text-muted-foreground">{t(label)}</div><div className="mt-0.5 text-sm font-semibold">{value}</div></div>
						</div>
					))}
				</div>
				<div className="border-t border-border px-5 py-3 text-xs text-muted-foreground sm:px-6">
					{t("These are product defaults for reference. Payment accounts and wallet limits are configurable below.")}
				</div>
			</section>

			{paymentAccounts.isError ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">{getErrorMessage(paymentAccounts.error)}</div>
			) : paymentAccounts.data ? (
				<PaymentAccountsForm canManage={canManage} isLoading={paymentAccounts.isPending} value={paymentAccounts.data} />
			) : (
				<div aria-label={t("Loading payment setup")} className="ops-card h-40 animate-pulse" />
			)}

			{walletLimits.isError ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">{getErrorMessage(walletLimits.error)}</div>
			) : walletLimits.data ? (
				<WalletTransactionLimitsForm canManage={canManage} initialValue={walletLimits.data} />
			) : (
				<div aria-label={t("Loading wallet limits")} className="ops-card h-40 animate-pulse" />
			)}

			<section className="ops-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
				<div className="flex items-start gap-3">
					<ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-300" />
					<div>
						<h3 className="text-sm font-semibold">{t("Betting exposure limits")}</h3>
						<p className="mt-1 text-sm text-muted-foreground">{t("2D and 3D stake limits, odds, and per-number exposure are managed separately.")}</p>
					</div>
				</div>
				<Link className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-secondary/50 px-4 text-sm font-semibold transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" to="/bet-limits">
					{t("Open bet limits")} <ArrowUpRight aria-hidden="true" className="size-4" />
				</Link>
			</section>
		</div>
	);
}
