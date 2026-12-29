import { useTranslation } from "react-i18next";
import { isMyanmarPhone } from "shared";
import { isPaymentReferenceLast6, normalizePaymentReferenceLast6 } from "../utils/wallet-formatters";

export function SenderFields({
	disabled,
	onPaymentReferenceChange,
	onSenderAccountNameChange,
	onSenderPhoneChange,
	paymentReference,
	senderAccountName,
	senderPhone,
	nameLabel,
	phoneLabel,
	showReference = true,
}: {
	disabled: boolean;
	onPaymentReferenceChange: (value: string) => void;
	onSenderAccountNameChange: (value: string) => void;
	onSenderPhoneChange: (value: string) => void;
	paymentReference: string;
	senderAccountName: string;
	senderPhone: string;
	nameLabel?: string;
	phoneLabel?: string;
	showReference?: boolean;
}) {
	const { t } = useTranslation();
	const displayNameLabel = nameLabel ?? t("wallet.form.senderName");
	const displayPhoneLabel = phoneLabel ?? t("wallet.form.senderPhone");
	const validPaymentReference = isPaymentReferenceLast6(paymentReference);
	const validPhone = isMyanmarPhone(senderPhone);

	return (
		<>
			<div className="grid gap-3 sm:grid-cols-2">
						<label className="space-y-2">
							<span className="text-sm font-medium">{displayNameLabel}</span>
							<input
								className="input-premium"
								disabled={disabled}
								maxLength={100}
								onChange={(event) => onSenderAccountNameChange(event.target.value)}
								placeholder={t("wallet.form.senderNamePlaceholder")}
								required
								value={senderAccountName}
								aria-label={displayNameLabel}
							/>
						</label>
						<label className="space-y-2">
							<span className="text-sm font-medium">{displayPhoneLabel}</span>
							<input
								className="input-premium"
								aria-describedby="wallet-sender-phone-help"
								aria-invalid={senderPhone.length > 0 && !validPhone}
								disabled={disabled}
								inputMode="tel"
								maxLength={13}
								onChange={(event) => onSenderPhoneChange(event.target.value)}
								placeholder={t("wallet.form.phonePlaceholder")}
								required
								type="tel"
								value={senderPhone}
								aria-label={displayPhoneLabel}
							/>
							<span className="block text-xs text-muted-foreground" id="wallet-sender-phone-help">
								{senderPhone.length > 0 && !validPhone
									? t("wallet.form.phoneInvalid")
									: t("wallet.form.phoneHelp")}
							</span>
						</label>
					</div>
			{showReference ? (
				<label className="space-y-2">
					<span className="text-sm font-medium">
						{t("wallet.form.transactionId")}
					</span>
					<input
						className="input-premium"
						aria-describedby="wallet-transaction-id-help"
						aria-invalid={paymentReference.length > 0 && !validPaymentReference}
						disabled={disabled}
						inputMode="numeric"
						maxLength={6}
						onChange={(event) => onPaymentReferenceChange(normalizePaymentReferenceLast6(event.target.value))}
						pattern="\d{6}"
						placeholder={t("wallet.form.transactionIdPlaceholder")}
						required
						value={paymentReference}
					/>
					<span className="block text-xs text-muted-foreground" id="wallet-transaction-id-help">
						{t("wallet.form.transactionIdHelp")}
					</span>
				</label>
			) : null}
		</>
	);
}
