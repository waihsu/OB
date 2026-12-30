import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Loader2, Plus, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type {
	BetPlacementReceipt,
	BetSlipRejectedNumber,
	BetSlipReviewStatus,
	SelectedNumberLimitInfo,
} from "../types";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";
import { BetSuccessReceipt } from "./bet-success-receipt";
import { NumberLimitHints } from "./number-limit-hints";
import { SelectedNumbers } from "./selected-numbers";
import { StakeCounter } from "./stake-counter";

export function MobileBetSlip({
	amount,
	amountValue,
	dismissReceipt,
	feedback,
	isBusy,
	isSubmitDisabled,
	lastReceipt,
	limits,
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
	selectedDrawSummary,
	selectedNumbers,
	slipWarning,
	totalStake,
	warnings,
}: {
	amount: string;
	amountValue: number;
	dismissReceipt: () => void;
	feedback: string | null;
	isBusy: boolean;
	isSubmitDisabled: boolean;
	lastReceipt: BetPlacementReceipt | null;
	limits?: { minBet: number };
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
	selectedDrawSummary: string | null;
	selectedNumbers: string[];
	slipWarning: string | null;
	totalStake: number;
	warnings: string[];
}) {
	const { t } = useTranslation();
	const [isOpen, setIsOpen] = useState(false);
	const reduceMotion = useReducedMotion();
	const isReviewing = reviewStatus === "checking";
	const hasNumbers = selectedNumbers.length > 0;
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
	const ReviewIcon =
		reviewStatus === "invalid" || reviewStatus === "error"
			? AlertTriangle
			: ShieldCheck;
	const compactActionLabel = t("bets.actions.reviewSlip");
	const reviewActionLabel =
		reviewStatus === "error"
			? t("bets.review.retry")
			: reviewStatus === "checking"
				? t("bets.review.checkingMessage")
				: t("bets.review.action");
	const canReview = hasNumbers && Boolean(selectedDrawSummary) && !isReviewing && !isBusy;
	const isReadyToPlace = hasNumbers && reviewStatus === "valid";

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
				aria-label={t("bets.slip.betSlip")}
				animate={{ y: 0 }}
				className="ob-mobile-bet-slip-dock fixed inset-x-0 z-50 px-3 lg:hidden"
				initial={reduceMotion ? false : { y: 18 }}
				role="region"
				transition={{ damping: 28, stiffness: 320, type: "spring" }}
			>
				<div
					className={[
						"ob-mobile-slip mx-auto max-w-md",
						isOpen ? "ob-mobile-slip-open" : "",
					].join(" ")}
				>
					{!isOpen ? (
						lastReceipt ? (
							<div className="ob-mobile-slip-compact ob-mobile-slip-compact-success">
								<button
									aria-label={t("bets.actions.viewReceipt")}
									aria-expanded={isOpen}
									className="ob-mobile-slip-summary"
									onClick={() => setIsOpen(true)}
									type="button"
								>
									<span className="ob-mobile-slip-summary-main">
										<strong className="text-sm font-semibold text-foreground">
											{t("bets.receipt.title")}
										</strong>
										<span className="text-xs text-muted-foreground">
											{t("bets.receipt.description", {
												count: lastReceipt.ticketCount,
											})}
										</span>
									</span>
								</button>
								<Button
									asChild
									className="ob-mobile-slip-place ob-mobile-slip-tickets-link"
								>
									<Link to="/bets">{t("bets.actions.viewTickets")}</Link>
								</Button>
							</div>
						) : (
							<div className="ob-mobile-slip-compact">
								<button
									aria-label={t("bets.actions.expandSlip")}
									aria-expanded={isOpen}
									className="ob-mobile-slip-summary"
									onClick={() => setIsOpen(true)}
									type="button"
								>
									<span className="ob-mobile-slip-summary-main">
										<strong className="text-sm font-semibold text-foreground">
											{t("bets.slip.betSlip")}
										</strong>
										<span className="flex items-center justify-between gap-2">
											<span className="text-xs text-muted-foreground">
												{t("bets.slip.numberCount", {
													count: selectedNumbers.length,
												})}
											</span>
											<strong className="numeric text-base text-foreground">
												<StakeCounter value={totalStake} />
											</strong>
										</span>
									</span>
								</button>
								<Button
									className="ob-mobile-slip-place"
									disabled={isBusy}
									onClick={() => setIsOpen(true)}
									type="button"
								>
									{isBusy ? (
										<Loader2 aria-hidden="true" className="size-4 animate-spin" />
									) : (
										<Plus aria-hidden="true" className="size-4" />
									)}
									<span>{compactActionLabel}</span>
								</Button>
							</div>
						)
					) : (
						<div className="ob-mobile-slip-expanded">
							<button
								aria-expanded={isOpen}
								aria-label={t("bets.actions.collapseSlip")}
								className="ob-mobile-slip-grabber"
								onClick={() => setIsOpen(false)}
								type="button"
							>
								<span />
							</button>

							{lastReceipt ? (
								<div className="ob-mobile-slip-success-content">
									<BetSuccessReceipt onDismiss={dismissReceipt} receipt={lastReceipt} />
								</div>
							) : (
								<>
									<header className="ob-mobile-slip-header">
										<div className="min-w-0">
											<h3>{t("bets.slip.betSlip")}</h3>
											{selectedDrawSummary ? (
												<p>{selectedDrawSummary}</p>
											) : null}
										</div>
										<button
											aria-label={t("bets.actions.close")}
											className="ob-mobile-slip-close"
											onClick={() => setIsOpen(false)}
											type="button"
										>
											<X aria-hidden="true" className="size-4" />
										</button>
									</header>

									<div className="ob-mobile-slip-body">
										{!hasNumbers ? (
											<SelectedNumbers
												numbers={selectedNumbers}
												onRemove={onNumberRemove}
											/>
										) : (
											<div className="ob-mobile-slip-fields">
												<SelectedNumbers
													numbers={selectedNumbers}
													onRemove={onNumberRemove}
												/>
												<NumberLimitHints
													amount={amountValue}
													limits={numberLimits}
													warnings={warnings}
												/>

												<div className="ob-mobile-slip-amount-section">
													<label>
														<span>{t("bets.slip.amountPerNumber")}</span>
														<input
															className="input-premium numeric"
															inputMode="numeric"
															min={minBet}
															onChange={(event) => onAmountChange(event.target.value)}
															step={1}
															type="number"
															value={amount}
														/>
													</label>
													<div className="ob-mobile-slip-quick-amounts">
														{quickAmounts.map((quickAmount) => (
															<button
																aria-pressed={amount === String(quickAmount)}
																className={[
																	"quick-amount-chip",
																	amount === String(quickAmount)
																		? "quick-amount-chip-active"
																		: "",
																].join(" ")}
																key={quickAmount}
																onClick={() => onAmountChange(String(quickAmount))}
																type="button"
															>
																{formatAmount(quickAmount)}
															</button>
														))}
													</div>
												</div>

												<section
													aria-label={t("bets.review.title")}
													className={`ob-mobile-slip-review ob-slip-review-card-${reviewTone}`}
												>
													<div className="ob-mobile-slip-review-copy">
														<span className="ob-mobile-slip-review-icon">
															{isReviewing ? (
																<Loader2 aria-hidden="true" className="size-4 animate-spin" />
															) : (
																<ReviewIcon aria-hidden="true" className="size-4" />
															)}
														</span>
														<div className="min-w-0 flex-1">
															<strong>{t("bets.review.title")}</strong>
															<p aria-live="polite">{reviewMessage}</p>
														</div>
													</div>
													{rejectedNumberDetails.length > 0 ? (
														<div className="review-rejected-list">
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
													{rejectedNumbers.length > 0 ? (
														<Button
															className="ob-mobile-slip-remove-rejected"
															onClick={onRejectedNumbersRemove}
															type="button"
															variant="outline"
														>
															{t("bets.review.removeRejected")}
														</Button>
													) : null}
													{reviewStatus === "valid" ? (
														<Button
															className="ob-mobile-slip-recheck"
															disabled={!canReview}
															onClick={onReview}
															size="sm"
															type="button"
															variant="outline"
														>
															{t("bets.review.recheck")}
														</Button>
													) : null}
												</section>

											{feedback || placeError || slipWarning ? (
												<div
													aria-live={placeError ? "assertive" : "polite"}
													className={[
														"ob-mobile-slip-feedback",
														placeError || slipWarning ? "is-error" : "",
													].join(" ")}
												>
													{placeError
														? getErrorMessage(placeError)
														: slipWarning ?? feedback}
												</div>
											) : null}
										</div>
									)}
								</div>

								<footer className="ob-mobile-slip-footer">
									{hasNumbers ? (
										<div className="ob-mobile-slip-totals">
											<div>
												<span>{t("bets.slip.numbers")}</span>
												<strong className="numeric">
													<StakeCounter
														format={(value) => String(value)}
														value={selectedNumbers.length}
													/>
												</strong>
											</div>
											<div>
												<span>{t("bets.slip.totalStake")}</span>
												<strong className="numeric">
													<StakeCounter value={totalStake} />
												</strong>
											</div>
										</div>
									) : null}
									{isReadyToPlace ? (
										<Button
											className="ob-mobile-slip-primary"
											disabled={isSubmitDisabled}
											type="submit"
										>
											<ShieldCheck aria-hidden="true" className="size-4" />
											<span>{t("bets.actions.placeBets")}</span>
										</Button>
									) : (
										<Button
											className="ob-mobile-slip-primary"
											disabled={!canReview}
											onClick={onReview}
											type="button"
										>
											{isReviewing ? (
												<Loader2 aria-hidden="true" className="size-4 animate-spin" />
											) : (
												<ShieldCheck aria-hidden="true" className="size-4" />
											)}
											<span>{hasNumbers ? reviewActionLabel : t("bets.actions.selectNumbers")}</span>
										</Button>
									)}
								</footer>
							</>
							)}
						</div>
					)}
				</div>
			</motion.section>
		</>
	);
}
