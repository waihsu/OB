import {
	ArrowDownToLine,
	ArrowUpFromLine,
	CheckCircle2,
	Clock3,
	CreditCard,
	Loader2,
	Plus,
	ShieldCheck,
	WalletCards,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmActionButton } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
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
	const balance = walletBalance ?? 0;
	const form = useWalletRequestForm(balance);
	const amount = form.numericAmount || 0;
	const balanceAfter =
		form.type === "withdrawal" ? balance - amount : balance + amount;
	const isWithdrawalOverBalance = form.type === "withdrawal" && amount > balance;
	const canSubmit =
		form.canSubmit &&
		!form.createRequest.isPending &&
		!form.isUploading &&
		!isWithdrawalOverBalance;
	const requestIcon =
		form.type === "withdrawal" ? (
			<ArrowUpFromLine className="size-4" />
		) : (
			<ArrowDownToLine className="size-4" />
		);

	return (
		<form className="premium-card wallet-request-form" onSubmit={form.submit}>
			<div className="wallet-request-form-header border-b border-white/10 px-4 py-4">
				<div className="wallet-form-heading">
					<div>
						<div className="section-eyebrow">{t("wallet.form.walletDesk")}</div>
						<h2 className="text-base font-semibold">{t("wallet.form.title")}</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("wallet.form.description")}
						</p>
					</div>
					<div className="wallet-request-mini-ledger" aria-label={t("wallet.form.requestAmount")}>
						<div>
							<span>{t("wallet.form.requestAmount")}</span>
							<strong className="numeric">{formatAmount(amount)}</strong>
						</div>
						<div>
							<span>{t("wallet.form.afterApproval")}</span>
							<strong
								className={`numeric ${
									isWithdrawalOverBalance ? "text-destructive" : ""
								}`}
							>
								{formatAmount(Math.max(balanceAfter, 0))}
							</strong>
						</div>
					</div>
				</div>
			</div>

			<div className="wallet-request-form-body grid gap-5 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.38fr)]">
				<div className="wallet-form-main space-y-4">
					<section className="wallet-form-section">
						<div className="wallet-form-step">
							<span>1</span>
							<div>
								<h3>{t("wallet.form.requestSetup")}</h3>
								<p>{t("wallet.form.requestSetupHint")}</p>
							</div>
						</div>
						<div className="wallet-form-control-grid">
							<RequestTypeSelector
								disabled={form.createRequest.isPending}
								onChange={form.setType}
								type={form.type}
							/>
							<div className="wallet-balance-tile">
								<div className="flex items-center gap-2 text-xs text-muted-foreground">
									<WalletCards className="size-4" />
									<span>{t("wallet.form.availableBalance")}</span>
								</div>
								<div className="numeric mt-1 text-lg font-semibold">
									{formatAmount(balance)}
								</div>
							</div>
						</div>
					</section>

					<section className="wallet-form-section">
						<div className="wallet-form-step">
							<span>2</span>
							<div>
								<h3>{t("wallet.form.amount")}</h3>
								<p>
									{form.type === "withdrawal"
										? t("wallet.form.withdrawalHint")
										: t("wallet.form.minimumDeposit", {
												amount: formatAmount(MIN_DEPOSIT_AMOUNT),
											})}
								</p>
							</div>
						</div>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-end">
							<AmountField
								amount={form.amount}
								disabled={form.createRequest.isPending}
								helperText={t("wallet.form.afterApproval")}
								minAmount={form.type === "deposit" ? MIN_DEPOSIT_AMOUNT : 1}
								onChange={form.setAmount}
							/>
							{form.type === "withdrawal" ? (
								<Button
									className="h-11 w-full shrink-0 sm:w-auto"
									onClick={() => form.setAmount(String(balance))}
									type="button"
									variant="outline"
								>
									{t("wallet.actions.max")}
								</Button>
							) : null}
						</div>
						{isWithdrawalOverBalance ? (
							<div className="wallet-field-alert">
								{t("wallet.toast.insufficientBalance", {
									amount: formatAmount(balance),
								})}
							</div>
						) : null}
					</section>

					<section className="wallet-form-section">
						<div className="wallet-form-step">
							<span>3</span>
							<div>
								<h3>
									{form.type === "withdrawal"
										? t("wallet.form.payoutDetails")
										: t("wallet.form.transferDetails")}
								</h3>
								<p>
									{form.type === "withdrawal"
										? t("wallet.form.payoutDetailsHint")
										: t("wallet.form.transferDetailsHint")}
								</p>
							</div>
						</div>

						{form.type === "deposit" ? (
							<div className="grid gap-4">
								<PaymentAccountSelect
									disabled={form.createRequest.isPending}
									groupedAccounts={form.groupedAccounts}
									isLoading={form.paymentAccounts.isPending}
									onChange={form.setPaymentAccountId}
									value={form.paymentAccountId}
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
						) : (
							<div className="grid gap-4">
								<div className="space-y-2">
									<span className="text-sm font-medium">
										{t("wallet.form.paymentMethod")}
									</span>
									<div className="wallet-method-grid">
										{(["kpay", "wavepay"] as const).map((method) => (
											<button
												className={[
													"wallet-method-button",
													form.selectedPaymentMethod === method
														? "wallet-method-button-active"
														: "",
												].join(" ")}
												key={method}
												onClick={() => form.setPaymentMethod(method)}
												type="button"
											>
												<CreditCard className="size-4" />
												<span>{paymentMethodLabel(method)}</span>
											</button>
										))}
									</div>
								</div>
								<SenderFields
									disabled={form.createRequest.isPending}
									nameLabel={t("wallet.form.recipientName")}
									onPaymentReferenceChange={() => {}}
									onSenderAccountNameChange={form.setSenderAccountName}
									onSenderPhoneChange={form.setSenderPhone}
									paymentReference=""
									phoneLabel={t("wallet.form.recipientPhone")}
									senderAccountName={form.senderAccountName}
									senderPhone={form.senderPhone}
									showReference={false}
								/>
							</div>
						)}
					</section>

					<label className="block space-y-2">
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

				<aside className="wallet-summary-rail space-y-4">
					<div className="wallet-summary-card">
						<div className="wallet-summary-card-header">
							<div className="wallet-summary-icon">{requestIcon}</div>
							<div>
								<div className="section-eyebrow">{t("wallet.form.review")}</div>
								<h3>{t(`wallet.request.${form.type}`)}</h3>
							</div>
						</div>
						<div className="wallet-summary-rows">
							<div>
								<span>{t("wallet.form.currentBalance")}</span>
								<strong className="numeric">{formatAmount(balance)}</strong>
							</div>
							<div>
								<span>{t("wallet.form.requestAmount")}</span>
								<strong className="numeric">{formatAmount(amount)}</strong>
							</div>
							<div>
								<span>{t("wallet.form.afterApproval")}</span>
								<strong
									className={`numeric ${
										isWithdrawalOverBalance ? "text-destructive" : ""
									}`}
								>
									{formatAmount(Math.max(balanceAfter, 0))}
								</strong>
							</div>
						</div>
						<div className="wallet-summary-status">
							{canSubmit ? (
								<>
									<CheckCircle2 className="size-4 text-emerald-200" />
									<span>{t("wallet.form.readyToSubmit")}</span>
								</>
							) : (
								<>
									<Clock3 className="size-4 text-amber-200" />
									<span>{t("wallet.form.needsDetails")}</span>
								</>
							)}
						</div>
					</div>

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
					) : (
						<div className="wallet-summary-card wallet-summary-note">
							<ShieldCheck className="size-5 text-emerald-200" />
							<div>
								<h3>{t("wallet.form.withdrawalReview")}</h3>
								<p>{t("wallet.form.withdrawalReviewHint")}</p>
							</div>
						</div>
					)}
				</aside>
			</div>

			<div className="wallet-request-form-footer flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{form.type === "withdrawal"
						? t("wallet.form.withdrawalHint")
						: t("wallet.form.description")}
				</div>
				{form.type === "withdrawal" ? (
					<ConfirmActionButton
						cancelLabel={t("wallet.actions.cancel")}
						className="h-11 w-full sm:w-auto"
						confirmLabel={t("wallet.actions.confirmWithdrawal")}
						description={
							<div className="text-sm">
								<div>
									{t("wallet.form.amount")}: {formatAmount(amount)}
								</div>
								<div className="mt-2">
									{t("wallet.form.balanceAfter")}:{" "}
									{formatAmount(Math.max(balanceAfter, 0))}
								</div>
							</div>
						}
						disabled={!canSubmit}
						isBusy={form.createRequest.isPending}
						onConfirm={() => void form.submitRequest()}
						title={t("wallet.actions.confirmWithdrawal")}
					>
						{form.createRequest.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Plus className="size-4" />
						)}
						<span>{t("wallet.actions.requestWithdrawal")}</span>
					</ConfirmActionButton>
				) : (
					<Button className="h-11 w-full sm:w-auto" disabled={!canSubmit} type="submit">
						{form.createRequest.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Plus className="size-4" />
						)}
						<span>{t("wallet.actions.submit")}</span>
					</Button>
				)}
			</div>
			{form.createRequest.isError || form.feedback ? (
				<div
					aria-live="polite"
					className={`border-t border-white/10 px-4 py-3 text-sm ${
						form.createRequest.isError
							? "text-destructive"
							: "text-muted-foreground"
					}`}
					role="status"
				>
					{form.createRequest.isError
						? getErrorMessage(form.createRequest.error)
						: form.feedback}
				</div>
			) : null}
		</form>
	);
}
