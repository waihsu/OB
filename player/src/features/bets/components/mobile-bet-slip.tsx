import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, ChevronUp, Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { SelectedNumberLimitInfo } from "../types";
import { NumberLimitHints } from "./number-limit-hints";
import { SelectedNumbers } from "./selected-numbers";
import { StakeCounter } from "./stake-counter";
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
	const [isOpen, setIsOpen] = useState(false);
	const reduceMotion = useReducedMotion();
	const isSuccess = Boolean(feedback) && !placeError && !isBusy;

	return (
		<>
			<AnimatePresence>
				{isOpen ? (
					<motion.button
						aria-label="Close bet slip"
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
				className="fixed inset-x-0 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-50 px-3 lg:hidden"
				initial={reduceMotion ? false : { y: 18 }}
				transition={{ damping: 28, stiffness: 320, type: "spring" }}
			>
				<div className="premium-card mx-auto max-w-md p-3 shadow-[0_-18px_48px_rgba(0,0,0,0.34)]">
					<button
						aria-expanded={isOpen}
						aria-label={isOpen ? "Collapse bet slip" : "Expand bet slip"}
						className="mx-auto mb-2 flex h-5 w-16 items-center justify-center rounded-full text-muted-foreground"
						onClick={() => setIsOpen((value) => !value)}
						type="button"
					>
						<span className="h-1 w-12 rounded-full bg-white/20" />
					</button>

				<div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
					<label className="min-w-0 space-y-1">
						<span className="text-xs font-medium text-muted-foreground">
							Amount per number
						</span>
						<input
							className="input-premium numeric h-10 min-w-0"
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
						<span>{isSuccess ? "Done" : "Place"}</span>
					</Button>
				</div>

				<div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
					{[100, 500, 1000, 5000].map((quickAmount) => (
						<button
							aria-pressed={amount === String(quickAmount)}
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

				<button
					aria-expanded={isOpen}
					className="mt-2 flex w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left"
					onClick={() => setIsOpen((value) => !value)}
					type="button"
				>
						<div className="min-w-0">
							<div className="section-eyebrow">Bet slip</div>
							<div className="mt-1 flex items-center gap-2">
								<span className="type-title-sm font-semibold text-emerald-100">
									<StakeCounter value={totalStake} />
								</span>
								<span className="text-xs text-muted-foreground">
									{selectedNumbers.length} number
									{selectedNumbers.length === 1 ? "" : "s"}
								</span>
							</div>
						</div>
						<span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200">
							{isOpen ? "Close" : "Details"}
							{isOpen ? <X className="size-3.5" /> : <ChevronUp className="size-3.5" />}
						</span>
				</button>

				<AnimatePresence initial={false}>
					{isOpen ? (
						<motion.div
							animate={{ height: "auto", opacity: 1 }}
							className="overflow-hidden"
							exit={{ height: 0, opacity: 0 }}
							initial={{ height: 0, opacity: 0 }}
							transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
						>
							<div className="mt-3 max-h-[56vh] space-y-3 overflow-y-auto border-t border-white/10 pt-3">
								<SelectedNumbers numbers={selectedNumbers} onRemove={onNumberRemove} />
								<NumberLimitHints
									amount={amountValue}
									limits={numberLimits}
									warnings={warnings}
								/>
								<div className="grid grid-cols-2 gap-2">
									<div className="metric-tile">
										<div className="text-xs text-muted-foreground">Numbers</div>
										<div className="type-title-sm mt-1 font-semibold">
											<StakeCounter
												format={(value) => String(value)}
												value={selectedNumbers.length}
											/>
										</div>
									</div>
									<div className="metric-tile">
										<div className="text-xs text-muted-foreground">Total stake</div>
										<div className="type-title-sm mt-1 font-semibold text-emerald-100">
											<StakeCounter value={totalStake} />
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
						</motion.div>
					) : null}
				</AnimatePresence>
			</div>
		</motion.section>
		</>
	);
}
