import { useTranslation } from "react-i18next";
import { formatAmount } from "../utils/wallet-formatters";

export function AmountField({
	amount,
	disabled,
	helperText,
	minAmount = 1,
	maxAmount,
	onChange,
	quickAmounts = [1000, 5000, 10_000, 50_000],
}: {
	amount: string;
	disabled: boolean;
	helperText?: string;
	minAmount?: number;
	maxAmount?: number;
	onChange: (amount: string) => void;
	quickAmounts?: number[];
}) {
	const { t } = useTranslation();

	return (
		<div className="wallet-amount-field">
			<label className="wallet-amount-input space-y-2">
				<div className="flex items-center justify-between gap-3">
					<span className="text-sm font-medium">{t("wallet.form.amount")}</span>
					{helperText ? (
						<span className="wallet-amount-helper">{helperText}</span>
					) : null}
				</div>
				<input
					className="input-premium"
					disabled={disabled}
					min={minAmount}
					max={maxAmount}
					onChange={(event) => onChange(event.target.value)}
					required
					type="number"
					value={amount}
				/>
				{minAmount > 1 ? (
					<span className="block text-xs text-muted-foreground">
						{t("wallet.form.minimumAmount", {
							amount: formatAmount(minAmount),
						})}
					</span>
				) : null}
			</label>
			<div className="wallet-quick-amount-grid" aria-label={t("wallet.form.quickAmount")}>
				{quickAmounts.map((quickAmount) => (
					<button
						className={[
							"wallet-quick-amount",
							amount === String(quickAmount)
								? "wallet-quick-amount-active"
								: "",
						].join(" ")}
						disabled={disabled}
						key={quickAmount}
						onClick={() => onChange(String(quickAmount))}
						type="button"
					>
						{formatAmount(quickAmount)}
					</button>
				))}
			</div>
		</div>
	);
}
