import {
	AlertTriangle,
	CheckCircle2,
	Clock3,
	CircleX,
	Radio,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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

const statusIcons = {
	awaiting: Clock3,
	error: AlertTriangle,
	live: Radio,
	lost: CircleX,
	open: CheckCircle2,
	pending: Clock3,
	settled: CheckCircle2,
	waiting: Clock3,
	won: CheckCircle2,
} satisfies Record<StatusPillStatus, LucideIcon>;

export function StatusPill({
	className,
	label,
	status,
}: {
	className?: string;
	label: string;
	status: StatusPillStatus;
}) {
	const Icon = statusIcons[status];
	return (
		<span className={cn("ob-status-pill", `ob-status-${status}`, className)}>
			<Icon aria-hidden="true" className="ob-status-icon" />
			<span>{label}</span>
		</span>
	);
}
