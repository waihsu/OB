import { Loader2, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConfirmActionButton } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { WalletRequest } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { formatAmount, formatDateTime, getErrorMessage, paymentMethodLabel, statusClass } from "../utils/wallet-formatters";

export function RequestTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: WalletRequest[];
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const cancelRequest = useMutation({
		mutationFn: operationsApi.cancelWalletRequest,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.walletRequests(),
			});
			showToast({
				message: "The request was cancelled and moved out of pending review.",
				title: "Wallet request cancelled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Cancel failed",
				tone: "error",
			});
		},
	});

	if (isLoading) {
		return (
			<div className="premium-card flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading requests</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="premium-card px-4 py-8 text-center text-sm text-muted-foreground">
				No wallet requests yet. Deposit or withdraw to start tracking.
			</div>
		);
	}

	return (
		<section className="premium-card">
			<div className="border-b border-white/10 px-4 py-3">
				<div className="section-eyebrow">Status</div>
				<h2 className="text-base font-semibold">Request tracking</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					Follow deposits and withdrawals from pending to completed.
				</p>
			</div>
			<div className="grid gap-3 p-4">
				{rows.map((request) => (
					<div className="premium-panel p-4" key={request.id}>
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="text-sm text-muted-foreground capitalize">
									{request.type}
								</div>
								<div className="type-title numeric mt-1 font-semibold">
									{formatAmount(request.amount)}
								</div>
							</div>
							<div className={`status-pill bg-white/90 capitalize ${statusClass(request.status)}`}>
								{request.status}
							</div>
						</div>
						<div className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Payment</div>
								<div className="mt-1 font-medium">
									{paymentMethodLabel(request.paymentMethod)}
								</div>
								<div className="mt-1 truncate text-xs text-muted-foreground">
									{request.paymentAccountName ?? "-"}
								</div>
							</div>
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Sender</div>
								<div className="mt-1 truncate font-medium">
									{request.senderAccountName ?? "-"}
								</div>
								<div className="mt-1 truncate text-xs text-muted-foreground">
									{request.senderPhone ?? "-"}
								</div>
							</div>
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Transaction ID</div>
								<div className="mt-1 truncate font-medium">
									{request.paymentReference ?? "-"}
								</div>
							</div>
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Created</div>
								<div className="mt-1 font-medium">
									{formatDateTime(request.createdAt)}
								</div>
							</div>
						</div>
						<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
							<div className="text-sm text-muted-foreground">
								{request.reviewNote ?? request.note ?? "No note"}
							</div>
							<div className="flex items-center gap-2">
								{request.paymentProofUrl ? (
									<a
										className="inline-flex h-9 items-center rounded-lg border border-white/10 bg-white/7 px-3 text-sm font-semibold text-emerald-200 hover:bg-white/12"
										href={request.paymentProofUrl}
										rel="noreferrer"
										target="_blank"
									>
										View proof
									</a>
								) : null}
								<ConfirmActionButton
									confirmLabel="Cancel request"
									description={
										<span>
											Cancel this {request.type} request for{" "}
											<span className="font-medium text-foreground">
												{formatAmount(request.amount)}
											</span>
											.
										</span>
									}
									disabled={
										request.status !== "pending" || cancelRequest.isPending
									}
									isBusy={cancelRequest.isPending}
									onConfirm={() => cancelRequest.mutate(request.id)}
									size="sm"
									title="Confirm wallet request cancellation"
									variant="outline"
								>
									{cancelRequest.isPending ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<XCircle className="size-4" />
									)}
									<span>Cancel</span>
								</ConfirmActionButton>
							</div>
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
