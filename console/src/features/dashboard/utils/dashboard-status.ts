export const statusClass = (status: string) => {
	switch (status) {
		case "open":
		case "won":
			return "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20";
		case "pending":
		case "draft":
		case "result_pending_review":
			return "bg-amber-300/10 text-amber-100 ring-amber-300/20";
		case "resulted":
			return "bg-teal-300/10 text-teal-100 ring-teal-300/20";
		case "settled":
			return "bg-violet-300/10 text-violet-100 ring-violet-300/20";
		case "cancelled":
		case "lost":
			return "bg-rose-300/10 text-rose-100 ring-rose-300/20";
		default:
			return "bg-secondary text-muted-foreground ring-border";
	}
};
