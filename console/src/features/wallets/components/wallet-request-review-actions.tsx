import { CheckCircle2, XCircle } from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action";
import type { WalletRequest } from "@/entities/operations/types";
import { formatAmount } from "../utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

type ReviewDecision = "approve" | "reject";

export function WalletRequestReviewActions({
	canOperate,
	inputClassName = "h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20",
	isBusy,
	onReview,
	onReviewNoteChange,
	request,
	reviewNote,
}: {
	canOperate: boolean;
	inputClassName?: string;
	isBusy: boolean;
	onReview: (decision: ReviewDecision) => void;
	onReviewNoteChange: (requestId: string, note: string) => void;
	request: WalletRequest;
	reviewNote: string;
}) {
	const { t } = useAdminI18n();
	if (request.status !== "pending") {
		return (
			<p className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
				{request.status === "cancelled"
					? t("Cancelled by the player. No review action is available.")
					: t("This request has already been reviewed.")}
			</p>
		);
	}

	const disabled = !canOperate || request.status !== "pending" || isBusy;

	return (
		<div className="space-y-2.5">
			<input
				className={inputClassName}
				disabled={disabled}
				maxLength={500}
				onChange={(event) => onReviewNoteChange(request.id, event.target.value)}
				placeholder={t("Review note")}
				value={reviewNote}
			/>
			<div className="flex flex-wrap gap-2">
				<ConfirmActionButton
					confirmLabel={t("Approve")}
					description={
						<span>
							{t("Approve this {{type}} request for", { type: t(request.type) })}{" "}
							<span className="font-medium text-foreground">
								{formatAmount(request.amount)}
							</span>
							. {t("Deposits credit the wallet; withdrawals debit it.")}
						</span>
					}
					disabled={disabled}
					isBusy={isBusy}
					onConfirm={() => onReview("approve")}
					size="sm"
					title={t("Confirm wallet request approval")}
				>
					<CheckCircle2 className="size-4" />
					<span>{t("Approve")}</span>
				</ConfirmActionButton>
				<ConfirmActionButton
					confirmLabel={t("Reject")}
					description={
						<span>
							{t("Reject this {{type}} request for", { type: t(request.type) })}{" "}
							<span className="font-medium text-foreground">
								{formatAmount(request.amount)}
							</span>
							. {t("No wallet movement will be created.")}
						</span>
					}
					disabled={disabled}
					isBusy={isBusy}
					onConfirm={() => onReview("reject")}
					size="sm"
					title={t("Confirm wallet request rejection")}
					variant="outline"
				>
					<XCircle className="size-4" />
					<span>{t("Reject")}</span>
				</ConfirmActionButton>
			</div>
		</div>
	);
}
