import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TicketCheck, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export function SelectedNumbers({
	numbers,
	onRemove,
}: {
	numbers: string[];
	onRemove: (value: string) => void;
}) {
	const { t } = useTranslation();
	const reduceMotion = useReducedMotion();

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
		<motion.div className="selected-number-list" layout>
			<AnimatePresence initial={false}>
				{numbers.map((number) => (
					<motion.button
						animate={{ opacity: 1, scale: 1, y: 0 }}
						className="selected-number-token focus-visible:ring-[3px] focus-visible:ring-ring/40"
						exit={reduceMotion ? undefined : { opacity: 0, scale: 0.92, y: -6 }}
						initial={reduceMotion ? false : { opacity: 0, scale: 0.92, y: 6 }}
						key={number}
						layout
						onClick={() => onRemove(number)}
						title={t("bets.selected.remove", { number })}
						transition={{ damping: 24, stiffness: 380, type: "spring" }}
						type="button"
						whileTap={reduceMotion ? undefined : { scale: 0.96 }}
					>
						<span className="numeric">{number}</span>
						<X className="size-3.5" />
					</motion.button>
				))}
			</AnimatePresence>
		</motion.div>
	);
}
