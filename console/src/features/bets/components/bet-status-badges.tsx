import type { BetStatus, DrawStatus } from "@/entities/operations/types";
import { drawStatusClass, statusClass } from "../utils/bet-status";

export function StatusBadge({ status }: { status: BetStatus }) {
	return (
		<span className={`status-pill capitalize ${statusClass[status]}`}>
			{status}
		</span>
	);
}

export function DrawStatusBadge({ status }: { status: DrawStatus | "unknown" }) {
	return (
		<span className={`status-pill capitalize ${drawStatusClass[status]}`}>
			{status}
		</span>
	);
}
