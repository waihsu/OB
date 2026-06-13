export function SenderFields({
	disabled,
	onPaymentReferenceChange,
	onSenderAccountNameChange,
	onSenderPhoneChange,
	paymentReference,
	senderAccountName,
	senderPhone,
}: {
	disabled: boolean;
	onPaymentReferenceChange: (value: string) => void;
	onSenderAccountNameChange: (value: string) => void;
	onSenderPhoneChange: (value: string) => void;
	paymentReference: string;
	senderAccountName: string;
	senderPhone: string;
}) {
	return (
		<>
			<div className="grid gap-3 sm:grid-cols-2">
				<label className="space-y-2">
					<span className="text-sm font-medium">Sender name</span>
					<input
						className="input-premium"
						disabled={disabled}
						maxLength={100}
						onChange={(event) => onSenderAccountNameChange(event.target.value)}
						placeholder="Name used in payment app"
						required
						value={senderAccountName}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Sender phone</span>
					<input
						className="input-premium"
						disabled={disabled}
						maxLength={30}
						onChange={(event) => onSenderPhoneChange(event.target.value)}
						placeholder="09..."
						required
						value={senderPhone}
					/>
				</label>
			</div>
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
		</>
	);
}
