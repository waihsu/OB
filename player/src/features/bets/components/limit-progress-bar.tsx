import { motion, useReducedMotion } from "framer-motion";

type LimitSeverity = "ok" | "warning" | "blocked";

const severityClass: Record<LimitSeverity, string> = {
	blocked: "limit-progress-fill-blocked",
	ok: "limit-progress-fill-ok",
	warning: "limit-progress-fill-warning",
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
			className="limit-progress-track"
			role="progressbar"
		>
			<motion.div
				animate={{ width: `${safeValue}%` }}
				className={`limit-progress-fill ${severityClass[severity]}`}
				initial={reduceMotion ? false : { width: 0 }}
				transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeOut" }}
			/>
		</div>
	);
}
