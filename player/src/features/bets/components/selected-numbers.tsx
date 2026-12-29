import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TicketCheck, X } from "lucide-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

export const SelectedNumbers = memo(function SelectedNumbers({
	numbers,
	onRemove,
}: {
	numbers: string[];
	onRemove: (value: string) => void;
}) {
	const { t } = useTranslation();
	const reduceMotion = useReducedMotion();
	const shouldAnimate = !reduceMotion && numbers.length <= 8;

	if (numbers.length === 0) {
		return (
			<div className="selected-number-empty">
				<div className="flex items-center gap-3">
					<div className="selected-number-empty-icon">
						<TicketCheck className="size-5" />
					</div>
					<div>
						<div className="font-semibold text-foreground">
							{t("bets.selected.empty")}
						</div>
						<div className="mt-0.5 text-xs text-muted-foreground">
							{t("bets.selected.description")}
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="selected-number-list">
			{shouldAnimate ? (
				<AnimatePresence initial={false}>
					{numbers.map((number) => (
						<motion.button
							animate={{ opacity: 1, scale: 1, y: 0 }}
							className="selected-number-token focus-visible:ring-[3px] focus-visible:ring-ring/40"
							exit={{ opacity: 0, scale: 0.94, y: -4 }}
							initial={{ opacity: 0, scale: 0.94, y: 4 }}
							key={number}
							onClick={() => onRemove(number)}
							title={t("bets.selected.remove", { number })}
							transition={{ duration: 0.14 }}
							type="button"
							whileTap={{ scale: 0.96 }}
						>
							<span className="numeric">{number}</span>
							<X className="size-3.5" />
						</motion.button>
					))}
				</AnimatePresence>
			) : (
				numbers.map((number) => (
					<button
						className="selected-number-token focus-visible:ring-[3px] focus-visible:ring-ring/40"
						key={number}
						onClick={() => onRemove(number)}
						title={t("bets.selected.remove", { number })}
						type="button"
					>
						<span className="numeric">{number}</span>
						<X className="size-3.5" />
					</button>
				))
			)}
		</div>
	);
});
