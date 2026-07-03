import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { SelectedNumberLimitInfo } from "../types";
import { NumberLimitHints } from "./number-limit-hints";
import { SelectedNumbers } from "./selected-numbers";
import { StakeCounter } from "./stake-counter";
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
	const { t } = useTranslation();
	const amountValue = Number(amount || 0);
	const isSuccess = Boolean(feedback) && !placeError && !isBusy;

	return (
		<div className="space-y-4">
			<label className="space-y-2">
				<span className="text-sm font-medium">{t("bets.slip.amountPerNumber")}</span>
				<input
					className="input-premium numeric"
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
						aria-pressed={amount === String(quickAmount)}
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
					<div className="text-xs text-muted-foreground">{t("bets.slip.numbers")}</div>
					<div className="type-title-sm mt-1 font-semibold">
						<StakeCounter format={(value) => String(value)} value={selectedNumbers.length} />
					</div>
				</div>
				<div className="metric-tile">
					<div className="text-xs text-muted-foreground">{t("bets.slip.totalStake")}</div>
					<div className="type-title-sm mt-1 font-semibold text-emerald-100">
						<StakeCounter value={totalStake} />
					</div>
				</div>
			</div>

			<Button
				className="h-12 w-full"
				disabled={isSubmitDisabled}
				type="submit"
			>
				<AnimatePresence initial={false} mode="wait">
					<motion.span
						animate={{ opacity: 1, scale: 1 }}
						exit={{ opacity: 0, scale: 0.8 }}
						initial={{ opacity: 0, scale: 0.8 }}
						key={isBusy ? "busy" : isSuccess ? "success" : "ready"}
						transition={{ duration: 0.16 }}
					>
						{isBusy ? (
							<Loader2 className="size-4 animate-spin" />
						) : isSuccess ? (
							<CheckCircle2 className="size-4" />
						) : (
							<Plus className="size-4" />
						)}
					</motion.span>
				</AnimatePresence>
				<span>
					{isSuccess ? t("bets.actions.submitted") : t("bets.actions.placeBets")}
				</span>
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
