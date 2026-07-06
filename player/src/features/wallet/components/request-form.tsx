import { Loader2, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/confirm-action";
import { AmountField } from "./amount-field";
import { PaymentAccountSelect } from "./payment-account-select";
import { ProofUploadField } from "./proof-upload-field";
import { ReceiverCard } from "./receiver-card";
import { RequestTypeSelector } from "./request-type-selector";
import { SenderFields } from "./sender-fields";
import { useWalletRequestForm } from "../hooks/use-wallet-request-form";
import {
	formatAmount,
	getErrorMessage,
	MIN_DEPOSIT_AMOUNT,
	paymentMethodLabel,
} from "../utils/wallet-formatters";

export function RequestForm({ walletBalance }: { walletBalance?: number }) {
	const { t } = useTranslation();
	const form = useWalletRequestForm();

	const balance = walletBalance ?? 0;

	return (
		<form className="premium-card wallet-request-form" onSubmit={form.submit}>
			<div className="wallet-request-form-header flex flex-col gap-3 border-b border-white/10 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<div className="section-eyebrow">{t("wallet.form.walletDesk")}</div>
					<h2 className="text-base font-semibold">{t("wallet.form.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("wallet.form.description")}
					</p>
				</div>
				<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-2 text-sm">
					<div className="text-xs text-muted-foreground">
						{t("wallet.form.requestAmount")}
					</div>
					<div className="numeric mt-1 font-semibold">
						{formatAmount(form.numericAmount || 0)}
					</div>
				</div>
			</div>
			<div className="wallet-request-form-body grid gap-5 p-4 md:grid-cols-[minmax(0,1fr)_minmax(280px,0.42fr)]">
				<div className="space-y-4">
					{form.type === "deposit" ? (
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<RequestTypeSelector
								disabled={form.createRequest.isPending}
								onChange={form.setType}
								type={form.type}
							/>
							<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 ">
								<div className="">
									<PaymentAccountSelect
										disabled={form.createRequest.isPending}
										groupedAccounts={form.groupedAccounts}
										isLoading={form.paymentAccounts.isPending}
										onChange={form.setPaymentAccountId}
										value={form.paymentAccountId}
									/>
								</div>
								<div className="shrink-0">
									<div className="rounded-lg border border-white/8 bg-white/4 px-3 py-2 text-sm sm:border-l sm:border-white/6 sm:pl-4">
										<div className="flex items-center gap-2">
											<span className="inline-flex items-center justify-center w-5 h-5 rounded bg-white/6 text-xs">👛</span>
											<div className="text-xs text-muted-foreground">
												{t("wallet.form.availableBalance")}
											</div>
										</div>
										<div className="numeric mt-1 font-semibold">{formatAmount(balance)}</div>
									</div>
								</div>
							</div>
						</div>
					) : (
						<div className="grid gap-3 items-center sm:grid-cols-3">
							<RequestTypeSelector
								disabled={form.createRequest.isPending}
								onChange={form.setType}
								type={form.type}
							/>
							<div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2">
								<span className="text-sm font-medium">
									{t("wallet.form.paymentMethod")}
								</span>
									<div className="flex gap-2">
										{(["kpay", "wavepay"] as const).map((method) => (
											<button
												key={method}
												type="button"
												className={[
													"h-11 min-w-[96px] rounded-lg border px-3 text-sm font-semibold capitalize transition flex items-center justify-center",
													form.selectedPaymentMethod === method
														? "border-emerald-300 bg-emerald-400 text-slate-950 shadow-md"
														: "border-white/10 bg-white/7 text-muted-foreground hover:bg-white/10 hover:text-foreground",
												].join(" ")}
												onClick={() => form.setPaymentMethod(method)}
											>
												<span className="inline-flex items-center justify-center w-5 h-5 rounded bg-white/8 text-xs mr-2">
													{method === "kpay" ? "K" : "W"}
												</span>
												{paymentMethodLabel(method)}
											</button>
										))}
									</div>
							</div>
							<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-2 text-sm sm:justify-self-end sm:border-l sm:border-white/6 sm:pl-4">
								<div className="text-xs text-muted-foreground">
									{t("wallet.form.availableBalance")}
								</div>
								<div className="numeric mt-1 font-semibold">{formatAmount(balance)}</div>
							</div>
						</div>
					)}

					<div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
						<AmountField
							amount={form.amount}
							disabled={form.createRequest.isPending}
							minAmount={form.type === "deposit" ? MIN_DEPOSIT_AMOUNT : 1}
							onChange={form.setAmount}
						/>
						{form.type === "withdrawal" ? (
							<Button
								className="h-11 w-full sm:w-auto"
								variant="outline"
								type="button"
								onClick={() => form.setAmount(String(balance))}
							>
								{t("wallet.actions.max")}
							</Button>
						) : null}
					</div>

					{form.type === "deposit" ? (
						<SenderFields
							disabled={form.createRequest.isPending}
							onPaymentReferenceChange={form.setPaymentReference}
							onSenderAccountNameChange={form.setSenderAccountName}
							onSenderPhoneChange={form.setSenderPhone}
							paymentReference={form.paymentReference}
							senderAccountName={form.senderAccountName}
							senderPhone={form.senderPhone}
						/>
					) : (
						<SenderFields
							disabled={form.createRequest.isPending}
							onPaymentReferenceChange={() => {}}
							onSenderAccountNameChange={form.setSenderAccountName}
							onSenderPhoneChange={form.setSenderPhone}
							paymentReference={""}
							senderAccountName={form.senderAccountName}
							senderPhone={form.senderPhone}
							nameLabel={t("wallet.form.recipientName")}
							phoneLabel={t("wallet.form.recipientPhone")}
							showReference={false}
						/>
					)}
				</div>

				<div className="space-y-4">
					{form.type === "deposit" ? (
						<>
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
						</>
					) : null}
				</div>

				<label className="space-y-2 lg:col-span-2">
					<span className="text-sm font-medium">{t("wallet.form.note")}</span>
					<input
						className="input-premium"
						disabled={form.createRequest.isPending}
						maxLength={500}
						onChange={(event) => form.setNote(event.target.value)}
						placeholder={t("wallet.form.notePlaceholder")}
						value={form.note}
					/>
				</label>
			</div>
			    <div className="wallet-request-form-footer flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="text-sm text-muted-foreground">
						{form.type === "withdrawal"
							? t("wallet.form.withdrawalHint")
							: t("wallet.form.description")}
					</div>
				    <div className="flex items-center justify-end">
				    {form.type === "withdrawal" ? (
						(() => {
							const amt = Number(form.amount) || 0;
							const after = balance - amt;
							const disabled =
								form.createRequest.isPending ||
								form.isUploading ||
								!form.canSubmit ||
								amt <= 0 ||
								amt > balance;

							return (
								<ConfirmActionButton
									className="h-11 w-full sm:w-auto"
									disabled={disabled}
									isBusy={form.createRequest.isPending}
									onConfirm={() => void form.submitRequest()}
									title={t("wallet.actions.confirmWithdrawal")}
									description={
										<div className="text-sm">
											<div>
												{t("wallet.form.amount")}: {formatAmount(amt)}
											</div>
											<div className="mt-2">
												{t("wallet.form.balanceAfter")}: {formatAmount(after)}
											</div>
										</div>
									}
									confirmLabel={t("wallet.actions.confirmWithdrawal")}
									cancelLabel={t("wallet.actions.cancel")}
								>
									{form.createRequest.isPending ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<Plus className="size-4" />
									)}
									<span>{t("wallet.actions.requestWithdrawal")}</span>
								</ConfirmActionButton>
							);
						})()
					) : (
						<Button
							className="h-11 w-full sm:w-auto"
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
							<span>{t("wallet.actions.submit")}</span>
						</Button>
					)}
			</div>
			</div>
			{form.createRequest.isError || form.feedback ? (
				<div
					role="status"
					aria-live="polite"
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
