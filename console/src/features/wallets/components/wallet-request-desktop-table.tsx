import type { WalletRequest } from "@/entities/operations/types";
import { PaymentEvidenceCell } from "./payment-evidence";
import { formatAmount, formatDateTime } from "../utils/wallet-formatters";
import { StatusBadge, TypeBadge } from "./wallet-request-badges";
import { WalletRequestReviewActions } from "./wallet-request-review-actions";
import { useAdminI18n } from "@/app/admin-i18n";

type ReviewDecision = "approve" | "reject";

export function WalletRequestDesktopTable({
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
		<div className="hidden lg:block">
			<table className="table-sticky w-full table-fixed text-left text-sm">
				<colgroup>
					<col className="w-[18%]" />
					<col className="w-[15%]" />
					<col className="w-[33%]" />
					<col className="w-[15%]" />
					<col className="w-[19%]" />
				</colgroup>
				<thead className="text-xs uppercase text-muted-foreground">
					<tr>
						<th className="px-4 py-3 font-medium">{t("Player")}</th>
						<th className="px-4 py-3 font-medium">{t("Request")}</th>
						<th className="px-4 py-3 font-medium">{t("Payment evidence")}</th>
						<th className="px-4 py-3 font-medium">{t("Timeline")}</th>
						<th className="px-4 py-3 font-medium">{t("Review")}</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((request) => (
						<tr
							className="border-b border-white/8 align-top transition-colors hover:bg-white/[0.03] last:border-b-0"
							key={request.id}
						>
							<td className="px-4 py-4">
								<div className="min-w-0">
									<div className="truncate font-semibold">{request.userName}</div>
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
							</td>
							<td className="px-4 py-4">
								<div className="space-y-2.5">
									<div>
										<div className="text-xs text-muted-foreground">{t("Amount")}</div>
										<div className="numeric mt-0.5 text-xl font-semibold tracking-normal">
											{formatAmount(request.amount)}
										</div>
									</div>
									<div className="flex flex-wrap gap-2">
										<TypeBadge type={request.type} />
										<StatusBadge status={request.status} />
									</div>
							<div className="inline-flex flex-col rounded-md border bg-muted/20 px-3 py-2 text-xs">
									<span className="text-muted-foreground">
										{t(request.status === "pending" ? "On approval" : "Wallet movement")}
									</span>
									<span className="mt-1 font-semibold">
										{request.status === "approved"
											? `${request.type === "deposit" ? "+" : "-"}${formatAmount(request.amount)}`
											: request.status === "pending"
												? `${request.type === "deposit" ? "+" : "-"}${formatAmount(request.amount)}`
											: t("No wallet movement")}
									</span>
								</div>
								</div>
							</td>
							<td className="px-4 py-4">
								<PaymentEvidenceCell onPreviewProof={onPreviewProof} request={request} />
							</td>
							<td className="px-4 py-4 text-xs text-muted-foreground">
								<div className="font-semibold text-foreground">
									{formatDateTime(request.createdAt)}
								</div>
								<div className="mt-2 leading-relaxed">
								{t("Player note:")} {request.note ?? "-"}
								</div>
								{request.status === "cancelled" ? (
									<div className="mt-2">{t("Cancelled by player. No wallet movement.")}</div>
								) : request.reviewedAt ? (
									<div className="mt-2">{t("Reviewed {{date}}", { date: formatDateTime(request.reviewedAt) })}</div>
								) : (
									<div className="mt-2">{t("Awaiting operator decision")}</div>
								)}
								{request.reviewNote ? (
								<div className="mt-2">{t("Review note:")} {request.reviewNote}</div>
								) : null}
								{request.reviewedByUserId ? (
								<div className="mt-2 break-all">{t("Reviewer:")} {request.reviewedByUserId}</div>
								) : null}
							</td>
							<td className="px-4 py-4">
								<WalletRequestReviewActions
									canOperate={canOperate}
									isBusy={isReviewPending}
									onReview={(decision) => onReview(request, decision)}
									onReviewNoteChange={onReviewNoteChange}
									request={request}
									reviewNote={reviewNoteById[request.id] ?? ""}
								/>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
