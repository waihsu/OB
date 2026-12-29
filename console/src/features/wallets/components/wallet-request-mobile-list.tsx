import type { WalletRequest } from "@/entities/operations/types";
import { PaymentEvidenceCell } from "./payment-evidence";
import { formatAmount, formatDateTime } from "../utils/wallet-formatters";
import { StatusBadge, TypeBadge } from "./wallet-request-badges";
import { WalletRequestReviewActions } from "./wallet-request-review-actions";
import { useAdminI18n } from "@/app/admin-i18n";

type ReviewDecision = "approve" | "reject";

export function WalletRequestMobileList({
	canOperate,
	isReviewPending,
	onPreviewProof,
	onReview,
	onReviewNoteChange,
	onUserSelected,
	reviewNoteById,
	rows,
}: {
	canOperate: boolean;
	isReviewPending: boolean;
	onPreviewProof: (request: WalletRequest) => void;
	onReview: (request: WalletRequest, decision: ReviewDecision) => void;
	onReviewNoteChange: (requestId: string, note: string) => void;
	onUserSelected: (userId: string) => void;
	reviewNoteById: Record<string, string>;
	rows: WalletRequest[];
}) {
	const { t } = useAdminI18n();
	return (
		<div className="divide-y lg:hidden">
			{rows.map((request) => (
				<article
					className="grid gap-4 px-4 py-4 text-sm xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)_minmax(0,1.05fr)]"
					key={request.id}
				>
					<div className="min-w-0 space-y-3">
						<div className="flex flex-wrap items-center gap-2">
							<TypeBadge type={request.type} />
							<StatusBadge status={request.status} />
						</div>
						<div>
							<div className="text-xs uppercase text-muted-foreground">{t("Player")}</div>
							<div className="mt-1 font-semibold">{request.userName}</div>
							<div className="mt-1 break-all text-xs text-muted-foreground">
								{request.userEmail}
							</div>
							<div className="mt-1 break-all text-xs text-muted-foreground">
								{request.userId}
							</div>
							<button
								className="mt-2 text-xs font-medium text-primary hover:underline"
								onClick={() => onUserSelected(request.userId)}
								type="button"
							>
								{t("Show ledger")}
							</button>
						</div>
						<div className="grid grid-cols-2 gap-2 text-xs">
							<div className="rounded-md border bg-muted/20 px-3 py-2">
								<div className="text-muted-foreground">{t("Amount")}</div>
								<div className="mt-1 text-sm font-semibold">
									{formatAmount(request.amount)}
								</div>
							</div>
							<div className="rounded-md border bg-muted/20 px-3 py-2">
								<div className="text-muted-foreground">{t("Created")}</div>
								<div className="mt-1 text-sm font-medium">
									{formatDateTime(request.createdAt)}
								</div>
							</div>
						</div>
					</div>

					<div className="min-w-0">
						<div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
							{t("Payment evidence")}
						</div>
						<PaymentEvidenceCell onPreviewProof={onPreviewProof} request={request} />
						<div className="mt-3 rounded-md border bg-muted/15 px-3 py-2 text-xs text-muted-foreground">
							<div>{t("Player note:")} {request.note ?? "-"}</div>
							{request.reviewNote ? (
								<div className="mt-1">{t("Review note:")} {request.reviewNote}</div>
							) : null}
						</div>
					</div>

					<div className="min-w-0 space-y-3">
						<div className="flex flex-wrap items-start justify-between gap-2">
							<div>
								<div className="text-xs font-medium uppercase text-muted-foreground">
									{t("Review")}
								</div>
								{request.status === "cancelled" ? (
									<div className="mt-1 text-xs text-muted-foreground">
										{t("Cancelled by player. No wallet movement.")}
									</div>
								) : request.reviewedAt ? (
									<div className="mt-1 text-xs text-muted-foreground">
										{t("Reviewed {{date}}", { date: formatDateTime(request.reviewedAt) })}
									</div>
								) : (
									<div className="mt-1 text-xs text-muted-foreground">
										{t("Awaiting operator decision")}
									</div>
								)}
								{request.reviewedByUserId ? (
									<div className="mt-1 break-all text-xs text-muted-foreground">
									{t("Reviewer:")} {request.reviewedByUserId}
									</div>
								) : null}
							</div>
						</div>
						<div className="grid grid-cols-2 gap-2 text-xs">
							<div className="rounded-md border bg-muted/30 px-3 py-2">
								<div className="text-muted-foreground">{t("Expected")}</div>
								<div className="mt-1 font-semibold">
									{formatAmount(request.amount)}
								</div>
							</div>
							<div className="rounded-md border bg-muted/30 px-3 py-2">
								<div className="text-muted-foreground">
									{t(request.status === "pending" ? "On approval" : "Wallet movement")}
								</div>
								<div className="mt-1 font-semibold">
									{request.status === "approved"
										? `${request.type === "deposit" ? "+" : "-"}${formatAmount(request.amount)}`
										: request.status === "pending"
											? `${request.type === "deposit" ? "+" : "-"}${formatAmount(request.amount)}`
										: t("No wallet movement")}
								</div>
							</div>
						</div>
						<WalletRequestReviewActions
							canOperate={canOperate}
							inputClassName="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
							isBusy={isReviewPending}
							onReview={(decision) => onReview(request, decision)}
							onReviewNoteChange={onReviewNoteChange}
							request={request}
							reviewNote={reviewNoteById[request.id] ?? ""}
						/>
					</div>
				</article>
			))}
		</div>
	);
}
