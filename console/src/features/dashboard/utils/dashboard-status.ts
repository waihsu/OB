export const statusClass = (status: string) => {
	switch (status) {
		case "open":
		case "won":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "pending":
		case "draft":
			return "bg-amber-50 text-amber-700 ring-amber-600/20";
		case "resulted":
			return "bg-blue-50 text-blue-700 ring-blue-600/20";
		case "settled":
			return "bg-violet-50 text-violet-700 ring-violet-600/20";
		case "cancelled":
		case "lost":
			return "bg-rose-50 text-rose-700 ring-rose-600/20";
		default:
			return "bg-slate-50 text-slate-700 ring-slate-600/20";
	}
};
