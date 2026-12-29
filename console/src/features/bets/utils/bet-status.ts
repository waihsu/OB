import type { BetStatus, DrawStatus } from "@/entities/operations/types";

export const statusClass: Record<BetStatus, string> = {
	cancelled: "bg-rose-300/10 text-rose-100 ring-rose-300/20",
	lost: "bg-secondary text-muted-foreground ring-border",
	pending: "bg-amber-300/10 text-amber-100 ring-amber-300/20",
	won: "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20",
};

export const drawStatusClass: Record<DrawStatus | "unknown", string> = {
	cancelled: "bg-rose-300/10 text-rose-100 ring-rose-300/20",
	closed: "bg-secondary text-muted-foreground ring-border",
	draft: "bg-amber-300/10 text-amber-100 ring-amber-300/20",
	open: "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20",
	result_pending_review: "bg-amber-300/10 text-amber-100 ring-amber-300/20",
	resulted: "bg-teal-300/10 text-teal-100 ring-teal-300/20",
	settled: "bg-violet-300/10 text-violet-100 ring-violet-300/20",
	unknown: "bg-secondary text-muted-foreground ring-border",
};
