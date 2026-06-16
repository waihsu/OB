export function SenderFields({
	disabled,
	onPaymentReferenceChange,
	onSenderAccountNameChange,
	onSenderPhoneChange,
	paymentReference,
	senderAccountName,
	senderPhone,
	nameLabel = "Sender name",
	phoneLabel = "Sender phone",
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
	return (
		<>
			<div className="grid gap-3 sm:grid-cols-2">
						<label className="space-y-2">
							<span className="text-sm font-medium">{nameLabel}</span>
							<input
								className="input-premium"
								disabled={disabled}
								maxLength={100}
								onChange={(event) => onSenderAccountNameChange(event.target.value)}
								placeholder="Name used in payment app"
								required
								value={senderAccountName}
								aria-label={nameLabel}
							/>
						</label>
						<label className="space-y-2">
							<span className="text-sm font-medium">{phoneLabel}</span>
							<input
								className="input-premium"
								disabled={disabled}
								maxLength={30}
								onChange={(event) => onSenderPhoneChange(event.target.value)}
								placeholder="09..."
								required
								value={senderPhone}
								aria-label={phoneLabel}
							/>
						</label>
					</div>
			{showReference ? (
				<label className="space-y-2">
					<span className="text-sm font-medium">Transaction ID</span>
					<input
						className="input-premium"
						disabled={disabled}
						maxLength={100}
						onChange={(event) => onPaymentReferenceChange(event.target.value)}
						placeholder="Transaction ID"
						required
						value={paymentReference}
					/>
				</label>
			) : null}
		</>
	);
}
