import { CheckCircle2, XCircle } from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action";
import type { WalletRequest } from "@/entities/operations/types";
import { formatAmount } from "../utils/wallet-formatters";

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
	if (request.status !== "pending") {
		return (
			<p className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
				{request.status === "cancelled"
					? "Cancelled by the player. No review action is available."
					: "This request has already been reviewed."}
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
				placeholder="Review note"
				value={reviewNote}
			/>
			<div className="flex flex-wrap gap-2">
				<ConfirmActionButton
					confirmLabel="Approve"
					description={
						<span>
							Approve this {request.type} request for{" "}
							<span className="font-medium text-foreground">
								{formatAmount(request.amount)}
							</span>
							. Deposits credit the wallet; withdrawals debit it.
						</span>
					}
					disabled={disabled}
					isBusy={isBusy}
					onConfirm={() => onReview("approve")}
					size="sm"
					title="Confirm wallet request approval"
				>
					<CheckCircle2 className="size-4" />
					<span>Approve</span>
				</ConfirmActionButton>
				<ConfirmActionButton
					confirmLabel="Reject"
					description={
						<span>
							Reject this {request.type} request for{" "}
							<span className="font-medium text-foreground">
								{formatAmount(request.amount)}
							</span>
							. No wallet movement will be created.
						</span>
					}
					disabled={disabled}
					isBusy={isBusy}
					onConfirm={() => onReview("reject")}
					size="sm"
					title="Confirm wallet request rejection"
					variant="outline"
				>
					<XCircle className="size-4" />
					<span>Reject</span>
				</ConfirmActionButton>
			</div>
		</div>
	);
}
