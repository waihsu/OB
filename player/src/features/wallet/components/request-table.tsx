import { ArrowDownToLine, ArrowUpFromLine, Loader2, ReceiptText, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ConfirmActionButton } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { WalletRequest } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	formatAmount,
	formatDateTime,
	getErrorMessage,
	paymentMethodLabel,
	statusClass,
} from "../utils/wallet-formatters";

function RequestProgress({ status }: { status: WalletRequest["status"] }) {
	const { t } = useTranslation();
	const isPending = status === "pending";
	const finalLabel = status === "approved" ? "completed" : status;
	const steps = [
		{ label: t("wallet.table.progress.submitted"), state: "done" },
		{
			label: t("wallet.table.progress.reviewing"),
			state: isPending ? "current" : "done",
		},
		{
			label: t(`wallet.table.progress.${finalLabel}`),
			state: isPending ? "waiting" : status === "approved" ? "done" : "stopped",
		},
	] as const;
	const currentIndex = isPending ? 1 : 2;

	return (
		<ol aria-label={t("wallet.table.progressLabel")} className="wallet-request-progress">
			{steps.map((step, index) => (
				<li
					aria-current={index === currentIndex ? "step" : undefined}
					className={`wallet-request-progress-step wallet-request-progress-${step.state}`}
					key={step.label}
				>
					<span aria-hidden="true" className="wallet-request-progress-marker" />
					<span>{step.label}</span>
				</li>
			))}
		</ol>
	);
}

export function RequestTable({
	error,
	isError,
	isLoading,
	onRetry,
	rows,
}: {
	error?: unknown;
	isError: boolean;
	isLoading: boolean;
	onRetry: () => void;
	rows: WalletRequest[];
}) {
	const { i18n, t } = useTranslation();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const cancelRequest = useMutation({
		mutationFn: operationsApi.cancelWalletRequest,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.walletRequests(),
			});
			showToast({
				message: t("wallet.table.cancelledMessage"),
				title: t("wallet.table.cancelledTitle"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: t("wallet.table.cancelFailed"),
				tone: "error",
			});
		},
	});

	if (isLoading) {
		return (
			<section className="premium-card wallet-request-table">
				<div className="wallet-request-table-header border-b border-white/10 px-4 py-3">
					<h2 className="text-base font-semibold">{t("wallet.table.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">{t("wallet.table.description")}</p>
				</div>
				<div aria-live="polite" className="wallet-request-state" role="status">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("wallet.table.loading")}</span>
				</div>
			</section>
		);
	}

	if (isError && rows.length === 0) {
		return (
			<section className="premium-card wallet-request-table">
				<div className="wallet-request-table-header border-b border-white/10 px-4 py-3">
					<h2 className="text-base font-semibold">{t("wallet.table.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">{t("wallet.table.description")}</p>
				</div>
				<div className="wallet-request-error" role="alert">
					<div>
						<strong>{t("wallet.table.loadError")}</strong>
						<p>{getErrorMessage(error)}</p>
					</div>
					<Button onClick={onRetry} type="button" variant="outline">
						{t("wallet.actions.refresh")}
					</Button>
				</div>
			</section>
		);
	}

	if (rows.length === 0) {
		return (
			<section aria-labelledby="wallet-request-history-title" className="premium-card wallet-request-table">
				<div className="wallet-request-table-header border-b border-white/10 px-4 py-3">
					<h2 className="text-base font-semibold" id="wallet-request-history-title">{t("wallet.table.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">{t("wallet.table.description")}</p>
				</div>
				<div className="wallet-request-empty">
					<div aria-hidden="true" className="wallet-request-empty-icon">
						<ReceiptText className="size-5" />
					</div>
					<p>{t("wallet.table.empty")}</p>
				</div>
			</section>
		);
	}

	return (
		<section className="premium-card wallet-request-table">
			<div className="wallet-request-table-header border-b border-white/10 px-4 py-3">
				<h2 className="text-base font-semibold">{t("wallet.table.title")}</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					{t("wallet.table.description")}
				</p>
			</div>
			<div className="wallet-request-list grid gap-2 p-3">
				{rows.map((request) => (
					<div className="premium-panel wallet-request-row" key={request.id}>
						<div className="wallet-request-row-main">
							<div className="wallet-request-primary">
								<div className="flex flex-wrap items-center gap-2">
									<div className="wallet-request-type-chip capitalize">
										{request.type === "deposit" ? (
											<ArrowDownToLine className="size-3.5" />
										) : (
											<ArrowUpFromLine className="size-3.5" />
										)}
										{t(`wallet.request.${request.type}`)}
									</div>
									<div
										className={`status-pill wallet-request-status capitalize ${statusClass(
											request.status,
										)}`}
									>
										{t(`wallet.status.${request.status}`)}
									</div>
								</div>
								<div className="wallet-request-amount type-title numeric font-semibold">
									{formatAmount(request.amount)}
								</div>
							</div>

							<div className="wallet-request-detail-grid">
								<div className="wallet-request-detail">
									<div className="wallet-request-detail-label">
										{t("wallet.table.payment")}
									</div>
									<div className="wallet-request-detail-value">
										{paymentMethodLabel(request.paymentMethod)}
									</div>
									<div className="wallet-request-detail-subvalue">
										{request.paymentAccountName ?? "-"}
									</div>
								</div>
								<div className="wallet-request-detail">
									<div className="wallet-request-detail-label">
										{t("wallet.table.sender")}
									</div>
									<div className="wallet-request-detail-value">
										{request.senderAccountName ?? "-"}
									</div>
									<div className="wallet-request-detail-subvalue">
										{request.senderPhone ?? "-"}
									</div>
								</div>
								<div className="wallet-request-detail">
									<div className="wallet-request-detail-label">
										{t("wallet.table.transactionId")}
									</div>
									<div className="wallet-request-detail-value">
										{request.paymentReference ?? "-"}
									</div>
								</div>
								<div className="wallet-request-detail">
									<div className="wallet-request-detail-label">
										{t("wallet.table.created")}
									</div>
									<div className="wallet-request-detail-value">
										{formatDateTime(request.createdAt, i18n.resolvedLanguage ?? i18n.language)}
									</div>
								</div>
							</div>

							<div className="wallet-request-actions">
								{request.paymentProofUrl ? (
									<a
										className="wallet-proof-link"
										href={request.paymentProofUrl}
										rel="noreferrer"
										target="_blank"
									>
										{t("wallet.actions.viewProof")}
									</a>
								) : null}
								<ConfirmActionButton
									confirmLabel={t("wallet.actions.cancelRequest")}
									description={
										t("wallet.table.cancelDescription", {
											amount: formatAmount(request.amount),
											type: t(`wallet.request.${request.type}`),
										})
									}
									disabled={
										request.status !== "pending" || cancelRequest.isPending
									}
									isBusy={cancelRequest.isPending}
									onConfirm={() => cancelRequest.mutate(request.id)}
									size="sm"
									title={t("wallet.table.confirmCancelTitle")}
									variant="outline"
								>
									{cancelRequest.isPending ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<XCircle className="size-4" />
									)}
									<span>{t("wallet.actions.cancel")}</span>
								</ConfirmActionButton>
							</div>
						</div>

						<RequestProgress status={request.status} />

						<div className="wallet-request-note-row">
							{request.reviewNote ?? request.note ?? t("wallet.table.noNote")}
						</div>
					</div>
				))}
			</div>
			{cancelRequest.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(cancelRequest.error)}
				</div>
			) : null}
		</section>
	);
}
