import { Ban, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConfirmActionButton } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { Bet } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

export function BetActions({ bet, canOperate }: { bet: Bet; canOperate: boolean }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const cancelBet = useMutation({
		mutationFn: operationsApi.cancelBet,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
			showToast({
				message: `#${bet.number} for ${formatAmount(bet.amount)}`,
				title: "Bet cancelled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Bet could not be cancelled",
				tone: "error",
			});
		},
	});

	return (
		<div className="space-y-2">
			<ConfirmActionButton
				confirmLabel="Cancel bet"
				description={
					<span>
						Cancel bet #{bet.number} for{" "}
						<span className="font-medium text-foreground">
							{formatAmount(bet.amount)}
						</span>
						. The stake will be refunded if the draw is still open.
					</span>
				}
				disabled={!canOperate || bet.status !== "pending" || cancelBet.isPending}
				isBusy={cancelBet.isPending}
				onConfirm={() => cancelBet.mutate(bet.id)}
				size="sm"
				title="Confirm bet cancellation"
				variant="outline"
			>
				{cancelBet.isPending ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<Ban className="size-4" />
				)}
				<span>Cancel</span>
			</ConfirmActionButton>
			{cancelBet.isError ? (
				<div className="text-xs text-destructive">
					{getErrorMessage(cancelBet.error)}
				</div>
			) : null}
		</div>
	);
}
