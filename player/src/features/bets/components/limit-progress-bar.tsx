import { motion, useReducedMotion } from "framer-motion";

type LimitSeverity = "ok" | "warning" | "blocked";

const severityClass: Record<LimitSeverity, string> = {
	blocked: "from-rose-400 via-rose-300 to-amber-200",
	ok: "from-emerald-400 via-teal-300 to-cyan-200",
	warning: "from-amber-300 via-orange-300 to-rose-300",
};

export function LimitProgressBar({
	label,
	severity,
	value,
}: {
	label: string;
	severity: LimitSeverity;
	value: number;
}) {
	const reduceMotion = useReducedMotion();
	const safeValue = Math.max(0, Math.min(100, value));

	return (
		<div
			aria-label={label}
			aria-valuemax={100}
			aria-valuemin={0}
			aria-valuenow={safeValue}
			className="h-2 overflow-hidden rounded-full bg-white/8 ring-1 ring-white/10"
			role="progressbar"
		>
			<motion.div
				animate={{ width: `${safeValue}%` }}
				className={`h-full rounded-full bg-gradient-to-r ${severityClass[severity]} shadow-[0_0_18px_rgba(34,197,94,0.28)]`}
				initial={reduceMotion ? false : { width: 0 }}
				transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeOut" }}
			/>
		</div>
	);
}
