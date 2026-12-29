import { ArrowDownRight, ArrowUpRight, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { WalletAdjustmentInput } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { createClientIdempotencyKey, formatAmount, getErrorMessage } from "../utils/wallet-formatters";

export function WalletAdjustForm({
	canOperate,
	onUserSelected,
}: {
	canOperate: boolean;
	onUserSelected: (userId: string) => void;
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [userId, setUserId] = useState("");
	const [amount, setAmount] = useState("10000");
	const [type, setType] = useState<"credit" | "debit">("credit");
	const [note, setNote] = useState("");
	const [pendingAdjustment, setPendingAdjustment] =
		useState<WalletAdjustmentInput | null>(null);
	const adjustWallet = useMutation({
		mutationFn: operationsApi.adjustWallet,
		onSuccess: async (result) => {
			onUserSelected(result.wallet.userId);
			await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.wallets() });
			showToast({
				message: result.idempotent
					? `Already processed. Balance ${formatAmount(result.wallet.balance)}`
					: `New balance ${formatAmount(result.wallet.balance)}`,
				title: result.idempotent
					? "Wallet adjustment already processed"
					: "Wallet adjusted",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Wallet adjustment failed",
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const input = {
			amount: Number(amount),
			idempotencyKey: createClientIdempotencyKey(),
			note,
			type,
			userId,
		} satisfies WalletAdjustmentInput;

		setPendingAdjustment(input);
	};

	return (
		<form className="rounded-md border bg-card" onSubmit={submit}>
			<div className="border-b px-4 py-3">
				<h2 className="text-sm font-semibold">Adjust wallet</h2>
			</div>
			<div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-6">
				<label className="space-y-2 xl:col-span-2">
					<span className="text-sm font-medium">User ID</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						onChange={(event) => setUserId(event.target.value)}
						placeholder="player user id"
						required
						value={userId}
					/>
				</label>

				<label className="space-y-2">
					<span className="text-sm font-medium">Type</span>
					<select
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						onChange={(event) => setType(event.target.value as "credit" | "debit")}
						value={type}
					>
						<option value="credit">credit</option>
						<option value="debit">debit</option>
					</select>
				</label>

				<label className="space-y-2">
					<span className="text-sm font-medium">Amount</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						min={1}
						onChange={(event) => setAmount(event.target.value)}
						required
						type="number"
						value={amount}
					/>
				</label>

				<label className="space-y-2 xl:col-span-2">
					<span className="text-sm font-medium">Note</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						onChange={(event) => setNote(event.target.value)}
						placeholder="optional note"
						value={note}
					/>
				</label>
			</div>

			<div className="flex items-center justify-between gap-3 border-t px-4 py-3">
				<div className="text-sm text-muted-foreground">
					{canOperate ? "Operator access enabled" : "Operator role required"}
				</div>
				<Button disabled={!canOperate || adjustWallet.isPending} type="submit">
					{adjustWallet.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : type === "credit" ? (
						<ArrowUpRight className="size-4" />
					) : (
						<ArrowDownRight className="size-4" />
					)}
					<span>{type === "credit" ? "Credit" : "Debit"}</span>
				</Button>
			</div>
			<ConfirmDialog
				confirmLabel={
					pendingAdjustment?.type === "credit" ? "Credit wallet" : "Debit wallet"
				}
				description={
					<span>
						{pendingAdjustment?.type === "credit" ? "Credit" : "Debit"}{" "}
						{formatAmount(pendingAdjustment?.amount ?? 0)}{" "}
						{pendingAdjustment?.type === "credit" ? "to" : "from"}{" "}
						<span className="font-medium text-foreground">
							{pendingAdjustment?.userId}
						</span>
						. This creates a ledger entry and changes the player balance.
					</span>
				}
				isBusy={adjustWallet.isPending}
				onCancel={() => setPendingAdjustment(null)}
				onConfirm={() => {
					if (pendingAdjustment) {
						adjustWallet.mutate(pendingAdjustment);
					}
					setPendingAdjustment(null);
				}}
				open={Boolean(pendingAdjustment)}
				title={
					pendingAdjustment?.type === "credit"
						? "Confirm manual credit"
						: "Confirm manual debit"
				}
			/>

			{adjustWallet.data ? (
				<div className="border-t px-4 py-3 text-sm text-muted-foreground">
					New balance: {formatAmount(adjustWallet.data.wallet.balance)}
				</div>
			) : null}

			{adjustWallet.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(adjustWallet.error)}
				</div>
			) : null}
		</form>
	);
}
