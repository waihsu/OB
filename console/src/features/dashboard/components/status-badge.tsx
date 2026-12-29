import { statusClass } from "../utils/dashboard-status";

export function StatusBadge({ status }: { status: string }) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusClass(status)}`}
		>
			{status}
		</span>
	);
}
