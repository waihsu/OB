import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SelectedNumberLimitInfo } from "../types";
import { NumberLimitHints } from "./number-limit-hints";
import { SelectedNumbers } from "./selected-numbers";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

export function BetSlipFields({
	amount,
	feedback,
	isBusy,
	isSubmitDisabled,
	limits,
	numberLimits,
	onAmountChange,
	onNumberRemove,
	placeError,
	selectedNumbers,
	totalStake,
	warnings,
}: {
	amount: string;
	feedback: string | null;
	isBusy: boolean;
	isSubmitDisabled: boolean;
	limits?: { minBet: number };
	numberLimits: SelectedNumberLimitInfo[];
	onAmountChange: (value: string) => void;
	onNumberRemove: (value: string) => void;
	placeError: unknown;
	selectedNumbers: string[];
	totalStake: number;
	warnings: string[];
}) {
	const amountValue = Number(amount || 0);

	return (
		<div className="space-y-4">
			<label className="space-y-2">
				<span className="text-sm font-medium">Amount per number</span>
				<input
					className="input-premium"
					min={limits?.minBet ?? 1}
					onChange={(event) => onAmountChange(event.target.value)}
					required
					type="number"
					value={amount}
				/>
			</label>

			<div className="flex flex-wrap gap-2">
				{[100, 500, 1000, 5000].map((quickAmount) => (
					<button
						className={[
							"inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition",
							amount === String(quickAmount)
								? "border-emerald-300 bg-emerald-400 text-slate-950"
								: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
						].join(" ")}
						key={quickAmount}
						onClick={() => onAmountChange(String(quickAmount))}
						type="button"
					>
						{formatAmount(quickAmount)}
					</button>
				))}
			</div>

			<SelectedNumbers numbers={selectedNumbers} onRemove={onNumberRemove} />

			<NumberLimitHints
				amount={amountValue}
				limits={numberLimits}
				warnings={warnings}
			/>

			<div className="grid grid-cols-2 gap-2">
				<div className="metric-tile">
					<div className="text-xs text-muted-foreground">Numbers</div>
					<div className="type-title-sm numeric mt-1 font-semibold">{selectedNumbers.length}</div>
				</div>
				<div className="metric-tile">
					<div className="text-xs text-muted-foreground">Total stake</div>
					<div className="type-title-sm numeric mt-1 font-semibold">{formatAmount(totalStake)}</div>
				</div>
			</div>

			<Button
				className="h-12 w-full"
				disabled={isSubmitDisabled}
				type="submit"
			>
				{isBusy ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<Plus className="size-4" />
				)}
				<span>Place bets</span>
			</Button>

			{feedback || placeError ? (
				<div
					className={`rounded-lg border px-3 py-2 text-sm ${
						placeError
							? "border-destructive/30 bg-destructive/10 text-destructive"
							: "bg-muted/40 text-muted-foreground"
					}`}
				>
					{placeError ? getErrorMessage(placeError) : feedback}
				</div>
			) : null}
		</div>
	);
}
