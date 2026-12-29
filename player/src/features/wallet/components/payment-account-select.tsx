import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { GroupedPaymentAccounts } from "../types";
import {
	paymentAccountLabel,
	paymentMethodLabel,
} from "../utils/wallet-formatters";

export function PaymentAccountSelect({
	disabled,
	groupedAccounts,
	isLoading,
	onChange,
	value,
}: {
	disabled: boolean;
	groupedAccounts: GroupedPaymentAccounts;
	isLoading: boolean;
	onChange: (value: string) => void;
	value: string;
}) {
	const { t } = useTranslation();

	return (
		<label className="space-y-2 sm:col-span-2">
			<span className="text-sm font-medium">{t("wallet.form.paymentAccount")}</span>
			<select
				className="input-premium"
				disabled={disabled}
				onChange={(event) => onChange(event.target.value)}
				required
				value={value}
			>
				<option value="">{t("wallet.form.selectAccount")}</option>
				{groupedAccounts.map(([method, accounts]) => (
					<optgroup key={method} label={paymentMethodLabel(method)}>
						{accounts.map((account) => (
							<option key={account.id} value={account.id}>
								{paymentAccountLabel(account)} - {account.phone}
							</option>
						))}
					</optgroup>
				))}
			</select>
			{isLoading ? (
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<Loader2 className="size-3 animate-spin" />
					<span>{t("wallet.form.loadingPaymentAccounts")}</span>
				</div>
			) : null}
		</label>
	);
}
