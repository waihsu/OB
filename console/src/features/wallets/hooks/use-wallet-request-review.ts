import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { WalletRequest } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import type { WalletReviewDecision } from "../types";
import { getErrorMessage } from "../utils/wallet-formatters";

export function useWalletRequestReview() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [reviewNoteById, setReviewNoteById] = useState<Record<string, string>>({});
	const [proofPreviewRequest, setProofPreviewRequest] =
		useState<WalletRequest | null>(null);
	const reviewRequest = useMutation({
		mutationFn: operationsApi.reviewWalletRequest,
		onSuccess: async (_result, input) => {
			setReviewNoteById({});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.walletRequests() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.users() }),
			]);
			showToast({
				title:
					input.decision === "approve"
						? "Wallet request approved"
						: "Wallet request rejected",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Wallet request review failed",
				tone: "error",
			});
		},
	});

	const updateReviewNote = (requestId: string, note: string) => {
		setReviewNoteById((current) => ({ ...current, [requestId]: note }));
	};

	const reviewWalletRequest = (
		request: WalletRequest,
		decision: WalletReviewDecision,
	) => {
		reviewRequest.mutate({
			decision,
			requestId: request.id,
			reviewNote: reviewNoteById[request.id],
		});
	};

	return {
		proofPreviewRequest,
		reviewNoteById,
		reviewRequest,
		reviewWalletRequest,
		setProofPreviewRequest,
		updateReviewNote,
	};
}
