import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WalletRequest } from "@/entities/operations/types";
import { ProofPreviewDialog } from "./payment-evidence";
import { WalletRequestDesktopTable } from "./wallet-request-desktop-table";
import { WalletRequestMobileList } from "./wallet-request-mobile-list";
export { WalletRequestFiltersForm } from "./wallet-request-filters-form";
import { useWalletRequestReview } from "../hooks/use-wallet-request-review";
import { exportWalletRequestsCsv } from "../utils/wallet-request-export";
import { getErrorMessage } from "../utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function WalletRequestTable({
	canOperate,
	isLoading,
	onUserSelected,
	rows,
}: {
	canOperate: boolean;
	isLoading: boolean;
	onUserSelected: (userId: string) => void;
	rows: WalletRequest[];
}) {
	const { t } = useAdminI18n();
	const review = useWalletRequestReview();

	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>{t("Loading wallet requests")}</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				{t("No wallet requests found.")}
			</div>
		);
	}

	return (
		<section className="rounded-md border bg-card">
			<ProofPreviewDialog
				onClose={() => review.setProofPreviewRequest(null)}
				request={review.proofPreviewRequest}
			/>
			<div className="flex flex-col gap-2 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-sm font-semibold">{t("Wallet requests")}</h2>
					<div className="mt-1 text-xs text-muted-foreground">
						{t("{{count}} wallet requests visible", { count: rows.length })}
					</div>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
					<div className="text-xs text-muted-foreground">
						{t("Approve only after matching amount, method, sender, proof, and transaction last 6.")}
					</div>
					<Button
						onClick={() => exportWalletRequestsCsv(rows)}
						size="sm"
						type="button"
						variant="outline"
					>
						<Download className="size-4" />
						<span>{t("Export CSV")}</span>
					</Button>
				</div>
			</div>
			<WalletRequestDesktopTable
				canOperate={canOperate}
				isReviewPending={review.reviewRequest.isPending}
				onPreviewProof={review.setProofPreviewRequest}
				onReview={review.reviewWalletRequest}
				onReviewNoteChange={review.updateReviewNote}
				onUserSelected={onUserSelected}
				reviewNoteById={review.reviewNoteById}
				rows={rows}
			/>
			<WalletRequestMobileList
				canOperate={canOperate}
				isReviewPending={review.reviewRequest.isPending}
				onPreviewProof={review.setProofPreviewRequest}
				onReview={review.reviewWalletRequest}
				onReviewNoteChange={review.updateReviewNote}
				onUserSelected={onUserSelected}
				reviewNoteById={review.reviewNoteById}
				rows={rows}
			/>
			{review.reviewRequest.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(review.reviewRequest.error)}
				</div>
			) : null}
		</section>
	);
}
