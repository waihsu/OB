import { ArrowDownToLine, ArrowUpFromLine, Loader2, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ConfirmActionButton } from "@/components/confirm-action";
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

export function RequestTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: WalletRequest[];
}) {
	const { t } = useTranslation();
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
			<div className="premium-card flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>{t("wallet.table.loading")}</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="premium-card px-4 py-8 text-center text-sm text-muted-foreground">
				{t("wallet.table.empty")}
			</div>
		);
	}

	return (
		<section className="premium-card wallet-request-table">
			<div className="wallet-request-table-header border-b border-white/10 px-4 py-3">
				<div className="section-eyebrow">{t("wallet.table.status")}</div>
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
										{request.status}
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
										{formatDateTime(request.createdAt)}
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
