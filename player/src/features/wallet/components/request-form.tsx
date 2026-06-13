import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AmountField } from "./amount-field";
import { PaymentAccountSelect } from "./payment-account-select";
import { ProofUploadField } from "./proof-upload-field";
import { ReceiverCard } from "./receiver-card";
import { RequestTypeSelector } from "./request-type-selector";
import { SenderFields } from "./sender-fields";
import { useWalletRequestForm } from "../hooks/use-wallet-request-form";
import { formatAmount, getErrorMessage } from "../utils/wallet-formatters";

export function RequestForm() {
	const form = useWalletRequestForm();

	return (
		<form className="premium-card" onSubmit={form.submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<div className="section-eyebrow">Wallet desk</div>
					<h2 className="text-base font-semibold">New wallet request</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Send transfer details and proof for operator review.
					</p>
				</div>
				<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-2 text-sm">
					<div className="text-xs text-muted-foreground">Request amount</div>
					<div className="numeric mt-1 font-semibold">
						{formatAmount(form.numericAmount || 0)}
					</div>
				</div>
			</div>
			<div className="grid gap-5 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.48fr)]">
				<div className="space-y-4">
					<div className="grid gap-3 sm:grid-cols-3">
						<RequestTypeSelector
							disabled={form.createRequest.isPending}
							onChange={form.setType}
							type={form.type}
						/>
						<PaymentAccountSelect
							disabled={form.createRequest.isPending}
							groupedAccounts={form.groupedAccounts}
							isLoading={form.paymentAccounts.isPending}
							onChange={form.setPaymentAccountId}
							value={form.paymentAccountId}
						/>
					</div>

					<AmountField
						amount={form.amount}
						disabled={form.createRequest.isPending}
						onChange={form.setAmount}
					/>

					<SenderFields
						disabled={form.createRequest.isPending}
						onPaymentReferenceChange={form.setPaymentReference}
						onSenderAccountNameChange={form.setSenderAccountName}
						onSenderPhoneChange={form.setSenderPhone}
						paymentReference={form.paymentReference}
						senderAccountName={form.senderAccountName}
						senderPhone={form.senderPhone}
					/>
				</div>

				<div className="space-y-4">
					<ReceiverCard
						receiver={form.receiver}
						receiverReady={form.receiverReady}
					/>
					<ProofUploadField
						disabled={form.createRequest.isPending}
						isUploading={form.isUploading}
						paymentProofUrl={form.paymentProofUrl}
						uploadProgress={form.uploadProgress}
						uploadProof={form.uploadProof}
					/>
				</div>

				<label className="space-y-2 lg:col-span-2">
					<span className="text-sm font-medium">Note</span>
					<input
						className="input-premium"
						disabled={form.createRequest.isPending}
						maxLength={500}
						onChange={(event) => form.setNote(event.target.value)}
						placeholder="Optional"
						value={form.note}
					/>
				</label>
			</div>
			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					Withdrawals require enough wallet balance.
				</div>
				<Button
					className="h-11"
					disabled={
						form.createRequest.isPending || form.isUploading || !form.canSubmit
					}
					type="submit"
				>
					{form.createRequest.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Submit</span>
				</Button>
			</div>
			{form.createRequest.isError || form.feedback ? (
				<div
					className={`border-t border-white/10 px-4 py-3 text-sm ${
						form.createRequest.isError
							? "text-destructive"
							: "text-muted-foreground"
					}`}
				>
					{form.createRequest.isError
						? getErrorMessage(form.createRequest.error)
						: form.feedback}
				</div>
			) : null}
		</form>
	);
}
