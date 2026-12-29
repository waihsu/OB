import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Loader2, Plus, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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

export function MobileBetSlip({
	amount,
	dismissReceipt,
	amountValue,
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
	selectedDrawSummary,
	rejectedNumberDetails,
	rejectedNumbers,
	reviewMessage,
	reviewStatus,
	selectedNumbers,
	slipWarning,
	totalStake,
	warnings,
}: {
	amount: string;
	dismissReceipt: () => void;
	amountValue: number;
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
	selectedDrawSummary: string | null;
	rejectedNumberDetails: BetSlipRejectedNumber[];
	rejectedNumbers: string[];
	reviewMessage: string;
	reviewStatus: BetSlipReviewStatus;
	selectedNumbers: string[];
	slipWarning: string | null;
	totalStake: number;
	warnings: string[];
}) {
	const { t } = useTranslation();
	const [isOpen, setIsOpen] = useState(false);
	const reduceMotion = useReducedMotion();
	const isSuccess = Boolean(feedback) && !placeError && !isBusy;
	const isReviewing = reviewStatus === "checking";
	const minBet = limits?.minBet ?? 1;
	const quickAmounts = [...new Set([minBet, 100, 500, 1000, 5000])]
		.filter((quickAmount) => quickAmount >= minBet)
		.sort((left, right) => left - right);
	const reviewTone =
		reviewStatus === "valid"
			? "valid"
			: reviewStatus === "invalid" || reviewStatus === "error"
				? "invalid"
				: "neutral";
	const compactActionLabel =
		isSuccess
			? t("bets.actions.viewReceipt")
			: t("bets.actions.reviewSlip");
	const ReviewIcon = reviewStatus === "valid" ? ShieldCheck : AlertTriangle;

	useEffect(() => {
		if (lastReceipt) {
			setIsOpen(true);
		}
	}, [lastReceipt]);

	return (
		<>
			<AnimatePresence>
				{isOpen ? (
					<motion.button
						aria-label={t("bets.actions.close")}
						className="fixed inset-0 z-[35] bg-black/45 backdrop-blur-sm lg:hidden"
						exit={{ opacity: 0 }}
						initial={{ opacity: 0 }}
						onClick={() => setIsOpen(false)}
						type="button"
					/>
				) : null}
			</AnimatePresence>

			<motion.section
				animate={{ y: 0 }}
				className="fixed inset-x-0 bottom-[calc(5.15rem+env(safe-area-inset-bottom))] z-50 px-3 lg:hidden"
				initial={reduceMotion ? false : { y: 18 }}
				transition={{ damping: 28, stiffness: 320, type: "spring" }}
			>
				<div className={["ob-mobile-slip mx-auto max-w-md", isOpen ? "ob-mobile-slip-open" : ""].join(" ")}>
					{!isOpen ? (
						<div className="ob-mobile-slip-compact">
							<button
								aria-expanded={isOpen}
								className="ob-mobile-slip-summary"
								onClick={() => setIsOpen(true)}
								type="button"
							>
								<strong className="text-sm font-semibold text-foreground">{t("bets.slip.betSlip")}</strong>
								<span className="mt-0.5 flex items-center gap-2">
									<strong className="numeric text-base text-foreground">
										<StakeCounter value={totalStake} />
									</strong>
									<span className="text-xs text-muted-foreground">
										{t("bets.slip.numberCount", { count: selectedNumbers.length })}
									</span>
								</span>
								<span className="mt-1 block max-w-[12rem] truncate text-xs text-muted-foreground">
									{selectedDrawSummary ?? t("bets.drawPicker.noDraw")}
								</span>
								<span className={`ob-slip-review-status ob-slip-review-status-${reviewTone}`}>
									{reviewStatus === "valid"
										? t("bets.review.readyShort")
						: reviewStatus === "error"
							? t("bets.review.retryShort")
										: reviewStatus === "invalid"
											? t("bets.review.invalidShort")
											: t("bets.review.needsReviewShort")}
								</span>
							</button>
							<Button
								className="ob-mobile-slip-place"
				disabled={isBusy}
				onClick={() => setIsOpen(true)}
				type="button"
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
								<span>{compactActionLabel}</span>
							</Button>
						</div>
					) : (
						<>
							<button
								aria-expanded={isOpen}
								aria-label={t("bets.actions.collapseSlip")}
								className="ob-mobile-slip-grabber mx-auto mb-2"
								onClick={() => setIsOpen(false)}
								type="button"
							>
								<span />
							</button>

							<div className="flex items-start justify-between gap-3">
								<div>
									<h3 className="text-lg font-bold text-foreground">
										{t("bets.slip.selectedNumbers")}
									</h3>
									<div className="mt-1 text-sm text-muted-foreground">
										{selectedDrawSummary ?? t("bets.drawPicker.noDraw")}
									</div>
								</div>
								<button
									aria-label={t("bets.actions.close")}
									className="ob-mobile-slip-close"
									onClick={() => setIsOpen(false)}
									type="button"
								>
									<X className="size-4" />
								</button>
							</div>

							<div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
								{lastReceipt ? (
									<div className="col-span-2">
										<BetSuccessReceipt onDismiss={dismissReceipt} receipt={lastReceipt} />
									</div>
								) : null}
								<label className="min-w-0 space-y-1">
									<span className="text-xs font-medium text-muted-foreground">
										{t("bets.slip.amountPerNumber")}
									</span>
									<input
										className="input-premium numeric h-12 min-w-0 text-base"
									min={minBet}
										onChange={(event) => onAmountChange(event.target.value)}
										required
										type="number"
										value={amount}
									/>
								</label>
								<Button
									className="h-12 shrink-0 px-4"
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
									<span>{isSuccess ? t("bets.actions.done") : t("bets.actions.place")}</span>
								</Button>
							</div>

							<div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
								{quickAmounts.map((quickAmount) => (
									<button
										aria-pressed={amount === String(quickAmount)}
										className={[
											"quick-amount-chip",
											amount === String(quickAmount) ? "quick-amount-chip-active" : "",
										].join(" ")}
										key={quickAmount}
										onClick={() => onAmountChange(String(quickAmount))}
										type="button"
									>
										{formatAmount(quickAmount)}
									</button>
								))}
							</div>

							<div className={`ob-slip-review-card ob-slip-review-card-${reviewTone} mt-3`}>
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
								<div className="mt-3 grid grid-cols-2 gap-2">
									<Button
										className="h-10"
										disabled={isReviewing || selectedNumbers.length === 0}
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
										className="h-10"
										disabled={rejectedNumbers.length === 0}
										onClick={onRejectedNumbersRemove}
										type="button"
										variant="outline"
									>
										<span>{t("bets.review.removeRejectedShort")}</span>
									</Button>
								</div>
							</div>

							<div className="ob-mobile-slip-body mt-3 max-h-[52vh] space-y-3 overflow-y-auto pt-3">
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
											<StakeCounter
												format={(value) => String(value)}
												value={selectedNumbers.length}
											/>
										</div>
									</div>
									<div className="metric-tile">
										<div className="text-xs text-muted-foreground">{t("bets.slip.totalStake")}</div>
										<div className="type-title-sm mt-1 font-semibold text-foreground">
											<StakeCounter value={totalStake} />
										</div>
									</div>
								</div>
								{feedback || placeError ? (
									<div
										aria-live={placeError ? "assertive" : "polite"}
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
						</>
					)}
			</div>
		</motion.section>
		</>
	);
}
