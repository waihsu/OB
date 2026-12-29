import { CheckCircle2, Flag, Loader2, Target } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmActionButton } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { Draw } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	formatAmount,
	getDrawNumberLength,
	getErrorMessage,
} from "../utils/draw-formatters";
import { displayStatus } from "../utils/draw-status";

export function DrawActions({ canOperate, draw }: { canOperate: boolean; draw: Draw }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [result, setResult] = useState(draw.result ?? "");
	const status = displayStatus(draw);
	const numberLength = getDrawNumberLength(draw);
	const invalidate = async () => {
		await queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
		await queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
		await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
		await queryClient.invalidateQueries({ queryKey: queryKeys.audit() });
	};
	const closeDraw = useMutation({
		mutationFn: operationsApi.closeDraw,
		onSuccess: async () => {
			await invalidate();
			showToast({
				message: draw.name,
				title: "Draw closed",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Close failed",
				tone: "error",
			});
		},
	});
	const setDrawResult = useMutation({
		mutationFn: operationsApi.setDrawResult,
		onSuccess: async () => {
			await invalidate();
			showToast({
				message: `${draw.name} result ${result}.`,
				title: "Result saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Result failed",
				tone: "error",
			});
		},
	});
	const confirmDrawResult = useMutation({
		mutationFn: operationsApi.confirmDrawResult,
		onSuccess: async () => {
			await invalidate();
			showToast({
				message: `${draw.name} result ${draw.result ?? "--"}.`,
				title: "Result confirmed",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Confirmation failed",
				tone: "error",
			});
		},
	});
	const normalizedResult = result.trim();
	const hasValidResult =
		new RegExp(`^\\d{${numberLength}}$`).test(normalizedResult);
	const previewDrawSettlement = useMutation({
		mutationFn: operationsApi.previewDrawSettlement,
	});
	const settleDrawWithResult = useMutation({
		mutationFn: () => operationsApi.settleDraw(draw.id),
		onSuccess: async (settlement) => {
			await invalidate();
			showToast({
				message: settlement.idempotent
					? `${draw.name} was already settled.`
					: `Winners ${settlement.winningBets}, payout ${formatAmount(settlement.totalPayout)}.`,
				title: "Draw settled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Settlement failed",
				tone: "error",
			});
		},
	});
	const isBusy =
		closeDraw.isPending ||
		setDrawResult.isPending ||
		confirmDrawResult.isPending ||
		previewDrawSettlement.isPending ||
		settleDrawWithResult.isPending;
	const canClose = canOperate && ["draft", "open"].includes(status);
	const canSetResult = canOperate && status === "closed";
	const canConfirm = canOperate && status === "result_pending_review";
	const canSettle =
		canOperate &&
		status === "resulted" &&
		Boolean(draw.result);
	const error =
		closeDraw.error ??
		setDrawResult.error ??
		confirmDrawResult.error ??
		previewDrawSettlement.error ??
		settleDrawWithResult.error;

	return (
		<div className="space-y-2">
			<div className="grid gap-2 lg:grid-cols-[auto_minmax(128px,1fr)_auto_auto] lg:items-center">
				<Button
					disabled={!canClose || isBusy}
					onClick={() => closeDraw.mutate(draw.id)}
					size="sm"
					type="button"
					variant="outline"
				>
					<Flag className="size-4" />
					<span>Close</span>
				</Button>
				<div className="grid grid-cols-[64px_1fr] gap-2">
					<input
						className="ops-input h-7 text-center"
						disabled={!canSetResult || isBusy}
						inputMode="numeric"
						maxLength={numberLength}
						onChange={(event) =>
							setResult(
								event.target.value.replace(/\D/g, "").slice(0, numberLength),
							)
						}
						placeholder={draw.gameType === "three_d" ? "000" : "00"}
						value={result}
					/>
					<Button
						disabled={!canSetResult || isBusy || !hasValidResult}
						onClick={() => setDrawResult.mutate({ drawId: draw.id, result })}
						size="sm"
						type="button"
						variant="outline"
					>
						<Target className="size-4" />
						<span>Result</span>
					</Button>
				</div>
				<ConfirmActionButton
					confirmLabel="Confirm result"
					description={
						<span>
							Confirm result{" "}
							<span className="font-medium text-foreground">
								{draw.result ?? "--"}
							</span>{" "}
							for <span className="font-medium text-foreground">{draw.name}</span>.
							This does not settle or move wallet funds.
						</span>
					}
					disabled={!canConfirm || isBusy}
					isBusy={confirmDrawResult.isPending}
					onConfirm={() => confirmDrawResult.mutate(draw.id)}
					size="sm"
					title="Confirm draw result"
				>
					<CheckCircle2 className="size-4" />
					<span>Confirm result</span>
				</ConfirmActionButton>
				<Button
					disabled={!canSettle || isBusy}
					onClick={() => previewDrawSettlement.mutate(draw.id)}
					size="sm"
					type="button"
					variant="outline"
				>
					{previewDrawSettlement.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Target className="size-4" />
					)}
					<span>Review settlement</span>
				</Button>
			</div>
			{error ? (
				<div className="text-xs text-destructive">{getErrorMessage(error)}</div>
			) : null}
			{settleDrawWithResult.data ? (
				<div className="text-xs text-muted-foreground">
					{settleDrawWithResult.data.idempotent
						? "Already settled."
						: `Winners ${settleDrawWithResult.data.winningBets}, losers ${settleDrawWithResult.data.losingBets}, payout ${formatAmount(settleDrawWithResult.data.totalPayout)}.`}
				</div>
			) : null}
			{previewDrawSettlement.data && !settleDrawWithResult.data ? (
				<div className="space-y-2 rounded-md border border-border bg-muted/30 p-3 text-xs">
					<div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-4">
						<div>Result <strong>{previewDrawSettlement.data.result}</strong></div>
						<div>Pending bets <strong>{previewDrawSettlement.data.totalBets}</strong></div>
						<div>Winners <strong>{previewDrawSettlement.data.winningBets}</strong></div>
						<div>Losers <strong>{previewDrawSettlement.data.losingBets}</strong></div>
					</div>
					<div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
						<span>Wallet payout total: <strong>{formatAmount(previewDrawSettlement.data.totalPayout)}</strong></span>
						<ConfirmActionButton
							confirmLabel="Settle draw"
							description={<span>Settle {draw.name} with result {previewDrawSettlement.data.result}. This preview shows {previewDrawSettlement.data.winningBets} winning bets and total payout {formatAmount(previewDrawSettlement.data.totalPayout)}.</span>}
							disabled={!canSettle || isBusy}
							isBusy={settleDrawWithResult.isPending}
							onConfirm={() => settleDrawWithResult.mutate()}
							size="sm"
							title="Confirm draw settlement"
						>
							{settleDrawWithResult.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
							<span>Settle</span>
						</ConfirmActionButton>
					</div>
				</div>
			) : null}
		</div>
	);
}
