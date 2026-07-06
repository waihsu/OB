import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useEffect, useRef } from "react";
import { ChipSelector, StatTile } from "@/components/premium";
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
	const minBet = limits?.minBet ?? 1;
	const quickAmounts = [...new Set([minBet, 100, 500, 1000, 5000])]
		.filter((quickAmount) => quickAmount >= minBet)
		.sort((left, right) => left - right);

	const wrapperRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const el = wrapperRef.current;
		if (!el) return;

		// smooth-scroll the ticket area to the bottom when selections change
		el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
	}, [selectedNumbers.length]);

	return (
		<div className="space-y-4">
			<label className="space-y-2">
				<span className="text-sm font-medium">{t("bets.slip.amountPerNumber")}</span>
				<input
					className="input-premium numeric"
					inputMode="numeric"
					min={minBet}
					onChange={(event) => onAmountChange(event.target.value)}
					required
					step={1}
					type="number"
					value={amount}
				/>
			</label>

			<ChipSelector
				onToggle={(quickAmount) => onAmountChange(String(quickAmount))}
				options={quickAmounts.map((quickAmount) => ({
					label: formatAmount(quickAmount),
					value: quickAmount,
				}))}
				selectedValues={[amountValue]}
			/>

			<div className="bet-slip-ticket-scroll" ref={wrapperRef}>
				<SelectedNumbers numbers={selectedNumbers} onRemove={onNumberRemove} />

				<NumberLimitHints
					amount={amountValue}
					limits={numberLimits}
					warnings={warnings}
				/>
			</div>

			<div className="grid grid-cols-2 gap-2">
				<StatTile
					className="min-h-16 gap-3 p-3"
					icon={CheckCircle2}
					label={t("bets.slip.numbers")}
					tone="info"
					value={<StakeCounter format={(value) => String(value)} value={selectedNumbers.length} />}
				/>
				<StatTile
					className="min-h-16 gap-3 p-3"
					icon={Plus}
					label={t("bets.slip.totalStake")}
					tone="success"
					value={<StakeCounter value={totalStake} />}
				/>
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
					{isSuccess
						? t("bets.actions.submitted")
						: selectedNumbers.length === 0
							? t("bets.actions.selectNumbers")
							: t("bets.actions.placeBets")}
				</span>
			</Button>

			{feedback || placeError ? (
				<div
					className={`rounded-lg border px-3 py-2 text-sm ${placeError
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
