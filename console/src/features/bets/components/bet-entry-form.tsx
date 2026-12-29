import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draw } from "@/entities/operations/types";
import { BetEntryFields } from "./bet-entry-fields";
import { QuickAmountButtons } from "./quick-amount-buttons";
import { SelectedDrawSummary } from "./selected-draw-summary";
import { useBetEntryForm } from "../hooks/use-bet-entry-form";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

export function BetEntryForm({
	canOperate,
	openDraws,
}: {
	canOperate: boolean;
	openDraws: Draw[];
}) {
	const form = useBetEntryForm({ canOperate, openDraws });

	return (
		<form className="ops-card" onSubmit={form.submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">Entry desk</div>
					<h2 className="ops-title-sm mt-1">Place bet</h2>
					<p className="mt-0.5 text-sm text-muted-foreground">
						Manual operator entry for active draws only.
					</p>
				</div>
				<div className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-sm">
					<span className="text-muted-foreground">Total stake </span>
					<span className="font-semibold">
						{formatAmount(Number(form.amount) || 0)}
					</span>
				</div>
			</div>
			<BetEntryFields
				amount={form.amount}
				canOperate={canOperate}
				drawId={form.selectedDrawId}
				isPending={form.placeBet.isPending}
				number={form.number}
				odds={form.odds}
				onAmountChange={form.setAmount}
				onDrawChange={form.setDrawId}
				onNumberChange={form.setNumber}
				onOddsChange={form.setOdds}
				onUserIdChange={form.setUserId}
				openDraws={openDraws}
				selectedDraw={form.selectedDraw}
				stakeLimits={form.stakeLimits}
				userId={form.userId}
			/>

			<QuickAmountButtons
				amount={form.amount}
				disabled={!canOperate || form.placeBet.isPending}
				onChange={form.setAmount}
				stakeLimits={form.stakeLimits}
			/>

			<SelectedDrawSummary draw={form.selectedDraw} />

			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{form.amountValidationMessage
						? form.amountValidationMessage
						: openDraws.length === 0
						? "No active draw is open for betting."
						: canOperate
							? "Operator access enabled"
							: "Operator role required"}
				</div>
				<Button disabled={!form.canSubmit} type="submit">
					{form.placeBet.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Place bet</span>
				</Button>
			</div>

			{form.placeBet.isError || form.feedback ? (
				<div
					className={`border-t border-white/10 px-4 py-3 text-sm ${
						form.placeBet.isError ? "text-destructive" : "text-muted-foreground"
					}`}
				>
					{form.placeBet.isError
						? getErrorMessage(form.placeBet.error)
						: form.feedback}
				</div>
			) : null}
		</form>
	);
}
