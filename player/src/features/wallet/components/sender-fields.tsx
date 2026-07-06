import { useTranslation } from "react-i18next";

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
								disabled={disabled}
								maxLength={30}
								onChange={(event) => onSenderPhoneChange(event.target.value)}
								placeholder="09..."
								required
								value={senderPhone}
								aria-label={displayPhoneLabel}
							/>
						</label>
					</div>
			{showReference ? (
				<label className="space-y-2">
					<span className="text-sm font-medium">
						{t("wallet.form.transactionId")}
					</span>
					<input
						className="input-premium"
						disabled={disabled}
						inputMode="numeric"
						maxLength={6}
						onChange={(event) => onPaymentReferenceChange(event.target.value)}
						pattern="\d{6}"
						placeholder={t("wallet.form.transactionIdPlaceholder")}
						required
						value={paymentReference}
					/>
				</label>
			) : null}
		</>
	);
}
