import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { formatAmount } from "../utils/bet-formatters";

export function StakeCounter({
	className,
	format = formatAmount,
	value,
}: {
	className?: string;
	format?: (value: number) => string;
	value: number;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<span className={["numeric inline-grid overflow-hidden", className].filter(Boolean).join(" ")}>
			<AnimatePresence initial={false} mode="popLayout">
				<motion.span
					animate={{ opacity: 1, y: 0 }}
					exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
					initial={reduceMotion ? false : { opacity: 0, y: 8 }}
					key={value}
					transition={{ damping: 24, stiffness: 360, type: "spring" }}
				>
					{format(value)}
				</motion.span>
			</AnimatePresence>
		</span>
	);
}
