import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
	ArrowDownToLine,
	ArrowLeft,
	ArrowRight,
	ArrowUpFromLine,
	Check,
	CheckCircle2,
	CreditCard,
	Loader2,
	RotateCcw,
	ShieldCheck,
	WalletCards,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { WalletRequestType } from "@/entities/operations/types";
import { isMyanmarPhone } from "shared";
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
	isPaymentReferenceLast6,
	paymentMethodLabel,
} from "../utils/wallet-formatters";

type Step = "amount" | "payment" | "proof" | "review";

export function RequestForm({
	requestIntent,
	walletBalance,
}: {
	requestIntent: { sequence: number; type: WalletRequestType };
	walletBalance?: number;
}) {
	const { t } = useTranslation();
	const balance = walletBalance ?? 0;
	const form = useWalletRequestForm(balance);
	const [stepIndex, setStepIndex] = useState(0);
	const setRequestType = form.setType;
	const lastRequestIntent = useRef(requestIntent.sequence);
	useEffect(() => {
		if (lastRequestIntent.current === requestIntent.sequence) return;
		lastRequestIntent.current = requestIntent.sequence;
		setRequestType(requestIntent.type);
		setStepIndex(0);
	}, [requestIntent, setRequestType]);
	const amount = form.numericAmount || 0;
	const balanceAfter = form.type === "withdrawal" ? balance - amount : balance + amount;
	const isWithdrawalOverBalance = form.type === "withdrawal" && amount > balance;
	const steps = useMemo<Step[]>(
		() =>
			form.type === "deposit"
				? form.isCashDeposit
					? ["amount", "payment", "review"]
					: ["amount", "payment", "proof", "review"]
				: ["amount", "payment", "review"],
		[form.isCashDeposit, form.type],
	);
	const step = steps[Math.min(stepIndex, steps.length - 1)];
	const isBusy = form.createRequest.isPending || form.isUploading;
	const amountReady = amount >= form.requestMinimum && amount <= form.requestMaximum && !isWithdrawalOverBalance;
	const detailsReady =
		form.type === "deposit"
			? form.receiverReady
			: Boolean(form.senderAccountName.trim()) && isMyanmarPhone(form.senderPhone);
	const proofReady =
		form.type === "withdrawal" ||
		(Boolean(form.senderAccountName.trim()) &&
			isMyanmarPhone(form.senderPhone) &&
			isPaymentReferenceLast6(form.paymentReference) &&
			Boolean(form.paymentProofKey.trim()));
	const canContinue = step === "amount" ? amountReady : step === "payment" ? detailsReady : step === "proof" ? proofReady : form.canSubmit;

	useEffect(() => {
		if (form.createRequest.isSuccess) {
			setStepIndex(0);
		}
	}, [form.createRequest.isSuccess]);

	const selectType = (type: typeof form.type) => {
		form.setType(type);
		setStepIndex(0);
	};
	const goNext = () => {
		if (canContinue && stepIndex < steps.length - 1) setStepIndex((current) => current + 1);
	};
	const goBack = () => setStepIndex((current) => Math.max(0, current - 1));
	const editDetails = () =>
		setStepIndex(form.type === "deposit" && !form.isCashDeposit ? 2 : 1);

	return (
		<form className="premium-card wallet-request-form wallet-wizard overflow-hidden" id="wallet-request-form" onSubmit={form.submit}>
			<div className="wallet-request-form-header border-b border-white/10 px-4 py-4 sm:px-6">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div className="flex items-start justify-between gap-3">
						<div>
							<h2 className="text-base font-semibold">{t("wallet.form.title")}</h2>
							<p className="mt-1 text-sm text-muted-foreground">{t("wallet.form.description")}</p>
						</div>
						{form.hasDraft ? (
							<Button
								className="shrink-0"
								disabled={isBusy}
								onClick={() => {
									form.resetRequest();
									setStepIndex(0);
								}}
								size="sm"
								type="button"
								variant="ghost"
							>
								<RotateCcw className="size-4" />
								{t("wallet.form.clearDraft")}
							</Button>
						) : null}
					</div>
					{step !== "amount" ? (
						<div className="wallet-wizard-balance">
							<div className="text-xs text-muted-foreground">{t("wallet.form.availableBalance")}</div>
							<strong className="numeric text-lg">{formatAmount(balance)}</strong>
						</div>
					) : null}
				</div>
				<div className="wallet-wizard-progress mt-5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
					{steps.map((item, index) => {
						const state = index < stepIndex ? "done" : index === stepIndex ? "current" : "pending";
						return (
							<div className={`wallet-wizard-step wallet-wizard-step-${state}`} key={item}>
								<span className="wallet-wizard-step-number">
									{state === "done" ? <Check className="size-3.5" /> : index + 1}
								</span>
								<span className="wallet-wizard-step-label">{t(`wallet.form.step${item[0].toUpperCase()}${item.slice(1)}`)}</span>
							</div>
						);
					})}
				</div>
			</div>

			<div className="wallet-wizard-body mx-auto w-full max-w-5xl p-4 sm:p-6">
				<div className="wallet-wizard-title mb-6">
					<h3 className="text-lg font-semibold">{t(`wallet.form.step${step[0].toUpperCase()}${step.slice(1)}`)}</h3>
					<p className="mt-1 text-sm text-muted-foreground">{t(`wallet.form.step${step[0].toUpperCase()}${step.slice(1)}Hint`)}</p>
				</div>

				{step === "amount" ? (
					<div className="space-y-5">
						<RequestTypeSelector disabled={isBusy} onChange={selectType} type={form.type} />
						<div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
							<AmountField
								amount={form.amount}
								disabled={isBusy}
								helperText={t("wallet.form.transactionLimits", {
									daily: formatAmount(form.type === "deposit" ? form.walletLimits.depositDailyMax : form.walletLimits.withdrawalDailyMax),
									max: formatAmount(form.requestMaximum),
									min: formatAmount(form.requestMinimum),
								})}
								maxAmount={form.requestMaximum}
								minAmount={form.requestMinimum}
								onChange={form.setAmount}
							/>
							{form.type === "withdrawal" ? <Button className="h-11" onClick={() => form.setAmount(String(Math.min(balance, form.requestMaximum)))} type="button" variant="outline">{t("wallet.actions.max")}</Button> : null}
						</div>
						<BalanceImpact
							currentLabel={t("wallet.form.currentBalance")}
							currentValue={formatAmount(balance)}
							isOverdrawn={isWithdrawalOverBalance}
							resultIcon={form.type === "deposit" ? <ArrowDownToLine className="size-4" /> : <ArrowUpFromLine className="size-4" />}
							resultLabel={t("wallet.form.afterApproval")}
							resultValue={formatAmount(Math.max(balanceAfter, 0))}
						/>
						{isWithdrawalOverBalance ? <div className="wallet-field-alert">{t("wallet.toast.insufficientBalance", { amount: formatAmount(balance) })}</div> : null}
					</div>
				) : null}

				{step === "payment" && form.type === "deposit" ? (
					<div className="grid gap-4">
						<fieldset className="space-y-2">
							<legend className="text-sm font-medium">{t("wallet.form.paymentMethod")}</legend>
							<div className="wallet-method-grid">
								{(["kpay", "wavepay", "cash"] as const).map((method) => (
									<button
										aria-pressed={form.selectedDepositPaymentMethod === method}
										className={["wallet-method-button", form.selectedDepositPaymentMethod === method ? "wallet-method-button-active" : ""].join(" ")}
										disabled={isBusy}
										key={method}
										onClick={() => form.setDepositPaymentMethod(method)}
										type="button"
									>
										<CreditCard className="size-4" />
										<span>{method === "cash" ? t("wallet.form.cashMethodLabel") : paymentMethodLabel(method)}</span>
									</button>
								))}
							</div>
						</fieldset>
						{form.isCashDeposit ? <div className="wallet-field-alert">{t("wallet.form.cashDepositHint")}</div> : <><PaymentAccountSelect disabled={isBusy} groupedAccounts={form.groupedAccounts} isLoading={form.paymentAccounts.isPending} onChange={form.setPaymentAccountId} value={form.paymentAccountId} /><ReceiverCard receiver={form.receiver} receiverReady={form.receiverReady} /></>}
					</div>
				) : null}

				{step === "payment" && form.type === "withdrawal" ? (
					<div className="grid gap-5">
						<fieldset className="space-y-2">
							<legend className="text-sm font-medium">{t("wallet.form.paymentMethod")}</legend>
							<div className="wallet-method-grid">
								{(["kpay", "wavepay"] as const).map((method) => (
									<button
										aria-pressed={form.selectedWithdrawalPaymentMethod === method}
										className={["wallet-method-button", form.selectedWithdrawalPaymentMethod === method ? "wallet-method-button-active" : ""].join(" ")}
										disabled={isBusy}
										key={method}
										onClick={() => form.setWithdrawalPaymentMethod(method)}
										type="button"
									>
										<CreditCard className="size-4" />
										<span>{paymentMethodLabel(method)}</span>
									</button>
								))}
							</div>
						</fieldset>
						<SenderFields disabled={isBusy} nameLabel={t("wallet.form.recipientName")} onPaymentReferenceChange={() => {}} onSenderAccountNameChange={form.setSenderAccountName} onSenderPhoneChange={form.setSenderPhone} paymentReference="" phoneLabel={t("wallet.form.recipientPhone")} senderAccountName={form.senderAccountName} senderPhone={form.senderPhone} showReference={false} />
						<NoteField disabled={isBusy} onChange={form.setNote} value={form.note} />
					</div>
				) : null}

				{step === "proof" ? <div className="grid gap-5"><SenderFields disabled={form.createRequest.isPending} onPaymentReferenceChange={form.setPaymentReference} onSenderAccountNameChange={form.setSenderAccountName} onSenderPhoneChange={form.setSenderPhone} paymentReference={form.paymentReference} senderAccountName={form.senderAccountName} senderPhone={form.senderPhone} /><ProofUploadField disabled={form.createRequest.isPending} isUploading={form.isUploading} paymentProofUrl={form.paymentProofUrl} uploadProgress={form.uploadProgress} uploadProof={form.uploadProof} /><NoteField disabled={form.createRequest.isPending} onChange={form.setNote} value={form.note} /></div> : null}

				{step === "review" ? (
					<div className="space-y-4">
						<div className="wallet-summary-card">
							<div className="wallet-summary-card-header">
								<div className="wallet-summary-icon">
									{form.type === "deposit" ? <ArrowDownToLine className="size-4" /> : <ArrowUpFromLine className="size-4" />}
								</div>
								<div>
									<h3>{t(`wallet.request.${form.type}`)}</h3>
								</div>
							</div>
							<div className="wallet-summary-rows">
								<ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.type")} onEdit={() => setStepIndex(0)} value={t(`wallet.request.${form.type}`)} />
								<ReviewRow editLabel={t("wallet.form.editAmount")} label={t("wallet.form.requestAmount")} onEdit={() => setStepIndex(0)} value={formatAmount(amount)} />
								<ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.paymentMethod")} onEdit={() => setStepIndex(1)} value={paymentMethodLabel(form.type === "deposit" ? form.selectedDepositPaymentMethod : form.selectedWithdrawalPaymentMethod)} />
								{form.type === "deposit" && !form.isCashDeposit ? (
									<>
										<ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.receiver")} onEdit={() => setStepIndex(1)} value={`${form.receiver?.phone ?? "-"} · ${form.receiver?.accountName ?? "-"}`} />
										<ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.senderName")} onEdit={editDetails} value={`${form.senderAccountName || "-"} · ${form.senderPhone || "-"}`} />
										<ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.transactionId")} onEdit={editDetails} value={form.paymentReference || "-"} />
										<ProofReview editLabel={t("wallet.form.editDetails")} onEdit={editDetails} paymentProofUrl={form.paymentProofUrl} />
									</>
								) : null}
								{form.type === "deposit" && form.isCashDeposit ? <ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.cashDeposit")} onEdit={() => setStepIndex(1)} value={t("wallet.form.cashDepositHint")} /> : null}
								{form.type === "withdrawal" ? <ReviewRow editLabel={t("wallet.form.editDetails")} label={t("wallet.form.recipientName")} onEdit={() => setStepIndex(1)} value={`${form.senderAccountName || "-"} · ${form.senderPhone || "-"}`} /> : null}
								<ReviewRow label={t("wallet.form.afterApproval")} value={formatAmount(Math.max(balanceAfter, 0))} />
							</div>
						</div>
						<div className="wallet-summary-card wallet-summary-note"><ShieldCheck className="size-5 text-emerald-200" /><div><h3>{form.type === "deposit" ? t("wallet.upload.ready") : t("wallet.form.withdrawalReview")}</h3><p>{form.type === "deposit" ? t("wallet.form.transferDetailsHint") : t("wallet.form.withdrawalReviewHint")}</p></div></div>
					</div>
				) : null}
			</div>

			<div className="wallet-request-form-footer wallet-wizard-footer flex flex-col gap-3 border-t border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
				<Button disabled={stepIndex === 0 || isBusy} onClick={goBack} type="button" variant="ghost"><ArrowLeft className="size-4" />{t("wallet.actions.back")}</Button>
				{step === "review" ? <Button className="h-11 sm:min-w-40" disabled={!form.canSubmit || isBusy} type="submit">{form.createRequest.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}{t(form.type === "deposit" ? "wallet.actions.submitDeposit" : "wallet.actions.submitWithdrawal")}</Button> : <Button className="h-11 sm:min-w-40" disabled={!canContinue || isBusy} onClick={goNext} type="button">{t("wallet.actions.next")}<ArrowRight className="size-4" /></Button>}
			</div>
			{form.createRequest.isSuccess ? <div className="wallet-request-success" role="status"><CheckCircle2 className="size-5" /><div><strong>{t(form.lastSubmittedType === "withdrawal" ? "wallet.toast.withdrawalSubmitted" : "wallet.toast.depositSubmitted")}</strong><span>{t("wallet.form.requestPendingHint")}</span></div></div> : null}
			{form.createRequest.isError || form.feedback ? <div aria-live="polite" className={`border-t border-white/10 px-4 py-3 text-sm ${form.createRequest.isError ? "text-destructive" : "text-muted-foreground"}`} role="status">{form.createRequest.isError ? getErrorMessage(form.createRequest.error) : form.feedback}</div> : null}
		</form>
	);
}

function BalanceImpact({
	currentLabel,
	currentValue,
	isOverdrawn,
	resultIcon,
	resultLabel,
	resultValue,
}: {
	currentLabel: string;
	currentValue: string;
	isOverdrawn: boolean;
	resultIcon: ReactNode;
	resultLabel: string;
	resultValue: string;
}) {
	return (
		<div aria-label={`${currentLabel}: ${currentValue}. ${resultLabel}: ${resultValue}.`} className="wallet-impact-strip" role="group">
			<div className="wallet-impact-item">
				<span className="wallet-impact-label"><WalletCards aria-hidden="true" className="size-4" />{currentLabel}</span>
				<strong className="wallet-impact-value numeric">{currentValue}</strong>
			</div>
			<ArrowRight aria-hidden="true" className="wallet-impact-direction size-4" />
			<div className="wallet-impact-item">
				<span className="wallet-impact-label">{resultIcon}{resultLabel}</span>
				<strong className={`wallet-impact-value numeric ${isOverdrawn ? "text-destructive" : ""}`}>{resultValue}</strong>
			</div>
		</div>
	);
}

function ReviewRow({ editLabel, label, onEdit, value }: { editLabel?: string; label: string; onEdit?: () => void; value: string }) {
	return (
		<div className="flex items-start justify-between gap-2">
			<div className="min-w-0">
				<span>{label}</span>
				<strong className="numeric">{value}</strong>
			</div>
			{onEdit && editLabel ? (
				<button className="shrink-0 text-xs font-semibold text-emerald-200 underline-offset-4 hover:underline" onClick={onEdit} type="button">{editLabel}</button>
			) : null}
		</div>
	);
}

function ProofReview({ editLabel, onEdit, paymentProofUrl }: { editLabel: string; onEdit: () => void; paymentProofUrl: string }) {
	const { t } = useTranslation();
	return <div className="flex items-start justify-between gap-2"><div><span>{t("wallet.form.screenshot")}</span>{paymentProofUrl ? <a href={paymentProofUrl} rel="noreferrer" target="_blank"><img alt={t("wallet.form.screenshot")} className="mt-2 size-14 rounded-lg border border-white/10 object-cover" src={paymentProofUrl} /></a> : <strong>-</strong>}</div><button className="shrink-0 text-xs font-semibold text-emerald-200 underline-offset-4 hover:underline" onClick={onEdit} type="button">{editLabel}</button></div>;
}

function NoteField({ disabled, onChange, value }: { disabled: boolean; onChange: (value: string) => void; value: string }) {
	const { t } = useTranslation();
	return <label className="block space-y-2"><span className="text-sm font-medium">{t("wallet.form.note")}</span><input className="input-premium" disabled={disabled} maxLength={500} onChange={(event) => onChange(event.target.value)} placeholder={t("wallet.form.notePlaceholder")} value={value} /></label>;
}
