import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SelectedNumberLimitInfo } from "../types";
import { NumberLimitHints } from "./number-limit-hints";
import { SelectedNumbers } from "./selected-numbers";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

export function MobileBetSlip({
	amount,
	amountValue,
	feedback,
	isBusy,
	isSubmitDisabled,
	limits,
	numberLimits,
	onAmountChange,
	onNumberRemove,
	placeError,
	selectedNumbers,
	slipWarning,
	totalStake,
	warnings,
}: {
	amount: string;
	amountValue: number;
	feedback: string | null;
	isBusy: boolean;
	isSubmitDisabled: boolean;
	limits?: { minBet: number };
	numberLimits: SelectedNumberLimitInfo[];
	onAmountChange: (value: string) => void;
	onNumberRemove: (value: string) => void;
	placeError: unknown;
	selectedNumbers: string[];
	slipWarning: string | null;
	totalStake: number;
	warnings: string[];
}) {
	return (
		<section className="fixed inset-x-0 bottom-20 z-30 px-3 lg:hidden">
			<div className="premium-card mx-auto max-w-md p-3 shadow-[0_-18px_48px_rgba(0,0,0,0.28)]">
				<div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
					<label className="min-w-0 space-y-1">
						<span className="text-xs font-medium text-muted-foreground">
							Amount per number
						</span>
						<input
							className="input-premium h-10 min-w-0"
							min={limits?.minBet ?? 1}
							onChange={(event) => onAmountChange(event.target.value)}
							required
							type="number"
							value={amount}
						/>
					</label>
					<Button
						className="h-10 shrink-0 px-4"
						disabled={isSubmitDisabled}
						type="submit"
					>
						{isBusy ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Plus className="size-4" />
						)}
						<span>Place</span>
					</Button>
				</div>

				<div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
					{[100, 500, 1000, 5000].map((quickAmount) => (
						<button
							className={[
								"inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-xs font-semibold transition",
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

				<details>
					<summary className="flex cursor-pointer list-none items-center justify-between gap-3">
						<div className="min-w-0">
							<div className="section-eyebrow">Bet slip</div>
							<div className="mt-1 flex items-center gap-2">
								<span className="type-title-sm numeric font-semibold">
									{formatAmount(totalStake)}
								</span>
								<span className="text-xs text-muted-foreground">
									{selectedNumbers.length} number
									{selectedNumbers.length === 1 ? "" : "s"}
								</span>
							</div>
						</div>
						<span className="text-xs font-semibold text-emerald-200">
							Details
						</span>
					</summary>
					<div className="mt-3 border-t border-white/10 pt-3">
						<div className="space-y-3">
							<SelectedNumbers
								numbers={selectedNumbers}
								onRemove={onNumberRemove}
							/>
							<NumberLimitHints
								amount={amountValue}
								limits={numberLimits}
								warnings={warnings}
							/>
							<div className="grid grid-cols-2 gap-2">
								<div className="metric-tile">
									<div className="text-xs text-muted-foreground">Numbers</div>
									<div className="type-title-sm numeric mt-1 font-semibold">
										{selectedNumbers.length}
									</div>
								</div>
								<div className="metric-tile">
									<div className="text-xs text-muted-foreground">Total stake</div>
									<div className="type-title-sm numeric mt-1 font-semibold">
										{formatAmount(totalStake)}
									</div>
								</div>
							</div>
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
							{slipWarning ? (
								<div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
									{slipWarning}
								</div>
							) : null}
						</div>
					</div>
				</details>
			</div>
		</section>
	);
}
