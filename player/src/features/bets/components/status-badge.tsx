import type { Bet, DrawStatus } from "@/entities/operations/types";
import { statusClass } from "../utils/bet-status";

export function StatusBadge({ status }: { status: DrawStatus | Bet["status"] }) {
	return <span className={`status-pill capitalize ${statusClass[status]}`}>{status}</span>;
}
