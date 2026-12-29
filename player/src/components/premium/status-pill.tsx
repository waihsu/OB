import { cn } from "@/lib/utils";

export type StatusPillStatus =
	| "awaiting"
	| "error"
	| "live"
	| "lost"
	| "open"
	| "pending"
	| "settled"
	| "waiting"
	| "won";

export function StatusPill({
	className,
	label,
	pulse,
	status,
}: {
	className?: string;
	label: string;
	pulse?: boolean;
	status: StatusPillStatus;
}) {
	const shouldPulse = pulse ?? status === "live";

	return (
		<span className={cn("premium-status-pill", `premium-status-${status}`, className)}>
			{shouldPulse ? <span className="premium-status-dot" aria-hidden="true" /> : null}
			{label}
		</span>
	);
}
