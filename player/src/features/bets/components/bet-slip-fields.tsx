import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Loader2, Plus, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useEffect, useRef } from "react";
import { ChipSelector, StatTile } from "@/components/premium";
import { Button } from "@/components/ui/button";
import type {
	BetPlacementReceipt,
	BetSlipRejectedNumber,
	BetSlipReviewStatus,
	SelectedNumberLimitInfo,
} from "../types";
import { NumberLimitHints } from "./number-limit-hints";
import { SelectedNumbers } from "./selected-numbers";
import { StakeCounter } from "./stake-counter";
import { BetSuccessReceipt } from "./bet-success-receipt";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

export function BetSlipFields({
	amount,
	dismissReceipt,
	feedback,
	isBusy,
	isSubmitDisabled,
	limits,
	lastReceipt,
	numberLimits,
	onAmountChange,
	onNumberRemove,
	onRejectedNumbersRemove,
	onReview,
	placeError,
	rejectedNumberDetails,
	rejectedNumbers,
	reviewMessage,
	reviewStatus,
	selectedNumbers,
	selectedDrawSummary,
	totalStake,
	warnings,
}: {
	amount: string;
	dismissReceipt: () => void;
	feedback: string | null;
	isBusy: boolean;
	isSubmitDisabled: boolean;
	limits?: { minBet: number };
	lastReceipt: BetPlacementReceipt | null;
	numberLimits: SelectedNumberLimitInfo[];
	onAmountChange: (value: string) => void;
	onNumberRemove: (value: string) => void;
	onRejectedNumbersRemove: () => void;
	onReview: () => void;
	placeError: unknown;
	rejectedNumberDetails: BetSlipRejectedNumber[];
	rejectedNumbers: string[];
	reviewMessage: string;
	reviewStatus: BetSlipReviewStatus;
	selectedNumbers: string[];
	selectedDrawSummary: string | null;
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
	const isReviewing = reviewStatus === "checking";
	const reviewTone =
		reviewStatus === "valid"
			? "valid"
			: reviewStatus === "invalid" || reviewStatus === "error"
				? "invalid"
				: "neutral";
	const ReviewIcon = reviewStatus === "valid" ? ShieldCheck : AlertTriangle;
	const placeLabel = isSuccess
		? t("bets.actions.submitted")
		: selectedNumbers.length === 0
			? t("bets.actions.selectNumbers")
			: reviewStatus !== "valid"
				? t("bets.review.reviewFirst")
				: t("bets.actions.placeBets");

	const wrapperRef = useRef<HTMLDivElement | null>(null);
	const previousSelectedCountRef = useRef(selectedNumbers.length);

	useEffect(() => {
		const el = wrapperRef.current;
		if (!el) return;

		const previousCount = previousSelectedCountRef.current;
		const addedCount = Math.max(0, selectedNumbers.length - previousCount);
		previousSelectedCountRef.current = selectedNumbers.length;

		if (selectedNumbers.length === 0 || addedCount === 0) {
			return;
		}

		el.scrollTo({
			behavior: addedCount > 1 ? "auto" : "smooth",
			top: el.scrollHeight,
		});
	}, [selectedNumbers.length]);

	return (
		<div className="ob-bet-slip space-y-4">
			{lastReceipt ? (
				<BetSuccessReceipt onDismiss={dismissReceipt} receipt={lastReceipt} />
			) : null}
			<div className="ob-slip-stake-panel">
				<div className="ob-slip-stake-head">
					<div>
						<strong>{t("bets.slip.amountPerNumber")}</strong>
					</div>
				<div className={`ob-slip-review-status ob-slip-review-status-${reviewTone}`}>
						{reviewStatus === "valid"
							? t("bets.review.readyShort")
							: reviewStatus === "error"
								? t("bets.review.retryShort")
							: reviewStatus === "invalid"
								? t("bets.review.invalidShort")
								: t("bets.review.needsReviewShort")}
					</div>
				</div>
				{selectedDrawSummary ? (
					<p className="mt-2 text-xs text-muted-foreground">{selectedDrawSummary}</p>
				) : null}
				<label className="ob-slip-amount-field">
					<span className="sr-only">{t("bets.slip.amountPerNumber")}</span>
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
			</div>

			<div className="ob-slip-summary-grid">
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

			<div className="ob-slip-numbers" ref={wrapperRef}>
				<SelectedNumbers numbers={selectedNumbers} onRemove={onNumberRemove} />

				<NumberLimitHints
					amount={amountValue}
					limits={numberLimits}
					warnings={warnings}
				/>
			</div>

			<div className={`ob-slip-review-card ob-slip-review-card-${reviewTone}`}>
				<div className="flex items-start gap-3">
					<div className="ob-slip-review-icon">
						{isReviewing ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<ReviewIcon className="size-4" />
						)}
					</div>
					<div className="min-w-0 flex-1">
						<div className="text-sm font-black text-foreground">
							{t("bets.review.title")}
						</div>
					<div aria-live="polite" className="mt-1 text-xs text-muted-foreground">
							{reviewMessage}
						</div>
						{rejectedNumberDetails.length > 0 ? (
							<div className="review-rejected-list mt-2">
								{rejectedNumberDetails.slice(0, 5).map((item) => (
									<div className="review-rejected-row" key={item.number}>
										<span className="review-rejected-chip numeric">
											{item.number}
										</span>
										<span>{item.reason}</span>
									</div>
								))}
								{rejectedNumberDetails.length > 5 ? (
									<div className="review-rejected-more">
										{t("bets.review.moreRejected", {
											count: rejectedNumberDetails.length - 5,
										})}
									</div>
								) : null}
							</div>
						) : null}
					</div>
				</div>
				<div className="mt-3 grid gap-2 sm:grid-cols-2">
					<Button
						disabled={
							isReviewing ||
							selectedNumbers.length === 0
						}
						onClick={onReview}
						type="button"
						variant={reviewStatus === "valid" ? "outline" : "default"}
					>
						{isReviewing ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<ShieldCheck className="size-4" />
						)}
						<span>
							{reviewStatus === "valid"
								? t("bets.review.recheck")
								: reviewStatus === "error"
									? t("bets.review.retry")
								: t("bets.review.action")}
						</span>
					</Button>
					<Button
						disabled={rejectedNumbers.length === 0}
						onClick={onRejectedNumbersRemove}
						type="button"
						variant="outline"
					>
						<span>{t("bets.review.removeRejected")}</span>
					</Button>
				</div>
			</div>

			<Button
				className="ob-slip-submit h-12 w-full"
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
					{placeLabel}
				</span>
			</Button>

			{feedback || placeError ? (
				<div
					aria-live={placeError ? "assertive" : "polite"}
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
