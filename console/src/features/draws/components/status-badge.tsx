import type { DrawStatus } from "@/entities/operations/types";
import { statusClass } from "../utils/draw-status";

export function StatusBadge({ status }: { status: DrawStatus }) {
	return (
		<span className={`status-pill capitalize ${statusClass[status]}`}>
			{status}
		</span>
	);
}
