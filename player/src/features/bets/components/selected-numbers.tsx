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
			<div className="rounded-lg border border-dashed border-white/15 bg-white/5 px-3 py-4 text-sm text-muted-foreground">
				<div className="flex items-center gap-3">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/7 text-emerald-200">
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
		<motion.div className="flex flex-wrap gap-2" layout>
			<AnimatePresence initial={false}>
				{numbers.map((number) => (
					<motion.button
						animate={{ opacity: 1, scale: 1, y: 0 }}
						className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-400 px-3 text-sm font-semibold text-slate-950 shadow-[0_10px_24px_rgba(16,185,129,0.18)] focus-visible:ring-[3px] focus-visible:ring-emerald-300/40"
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
						<X className="size-3.5 text-slate-950/60" />
					</motion.button>
				))}
			</AnimatePresence>
		</motion.div>
	);
}
