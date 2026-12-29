export function StatusBadge({ status }: { status: string }) {
	const tone =
		status === "approved" || status === "won" || status === "active"
			? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
			: status === "pending"
				? "bg-amber-50 text-amber-700 ring-amber-600/20"
				: status === "rejected" ||
						status === "cancelled" ||
						status === "lost" ||
						status === "suspended"
					? "bg-rose-50 text-rose-700 ring-rose-600/20"
					: "bg-slate-50 text-slate-700 ring-slate-600/20";

	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}
		>
			{status}
		</span>
	);
}
