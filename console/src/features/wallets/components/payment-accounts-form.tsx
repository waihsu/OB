import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PaymentAccounts } from "@/entities/operations/types";
import { PaymentAccountCard } from "./payment-account-card";
import { usePaymentAccountsForm } from "../hooks/use-payment-accounts-form";
import { getErrorMessage } from "../utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function PaymentAccountsForm({
	canManage,
	isLoading,
	value,
}: {
	canManage: boolean;
	isLoading: boolean;
	value?: PaymentAccounts;
}) {
	const { t } = useAdminI18n();
	const accounts = usePaymentAccountsForm(value);

	return (
		<form className="rounded-md border bg-card" onSubmit={accounts.submit}>
			<div className="flex items-center justify-between gap-3 border-b px-4 py-3">
				<div>
					<h2 className="text-sm font-semibold">{t("Payment accounts")}</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						{t("Shown to players before they submit deposit requests.")}
					</p>
				</div>
				<Button
					disabled={
						!canManage ||
						isLoading ||
						accounts.updateAccounts.isPending ||
						!accounts.hasChanges
					}
					type="submit"
				>
					{accounts.updateAccounts.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<CheckCircle2 className="size-4" />
					)}
					<span>{t("Save")}</span>
				</Button>
			</div>
			<div className="flex flex-wrap gap-2 border-b px-4 py-3">
				<Button
					disabled={!canManage || accounts.updateAccounts.isPending}
					onClick={() => accounts.addAccount("kpay")}
					size="sm"
					type="button"
					variant="outline"
				>
					<span>{t("Add KPay")}</span>
				</Button>
				<Button
					disabled={!canManage || accounts.updateAccounts.isPending}
					onClick={() => accounts.addAccount("wavepay")}
					size="sm"
					type="button"
					variant="outline"
				>
					<span>{t("Add WavePay")}</span>
				</Button>
			</div>
			<div className="grid gap-4 p-4 xl:grid-cols-2">
				{accounts.form.accounts.length === 0 ? (
					<div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground xl:col-span-2">
						{t("No payment accounts yet. Add KPay or WavePay for players to select.")}
					</div>
				) : null}
				{accounts.form.accounts.map((account) => (
					<PaymentAccountCard
						account={account}
						canManage={canManage}
						isSaving={accounts.updateAccounts.isPending}
						key={account.id}
						onRemove={accounts.removeAccount}
						onUpdate={accounts.updateAccount}
					/>
				))}
			</div>
			{accounts.updateAccounts.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(accounts.updateAccounts.error)}
				</div>
			) : null}
			{!canManage ? (
				<div className="border-t px-4 py-3 text-sm text-muted-foreground">
					{t("Admin role required to change payment accounts.")}
				</div>
			) : null}
		</form>
	);
}
