import type { Draw, DrawStatus } from "@/entities/operations/types";

export const isExpiredOpenDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) <= now;

export const displayStatus = (draw: Draw): DrawStatus =>
	isExpiredOpenDraw(draw) ? "closed" : draw.status;

export const statusClass: Record<DrawStatus, string> = {
	cancelled: "bg-rose-300/10 text-rose-100 ring-rose-300/20",
	closed: "bg-secondary text-muted-foreground ring-border",
	draft: "bg-amber-300/10 text-amber-100 ring-amber-300/20",
	open: "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20",
	result_pending_review: "bg-amber-300/10 text-amber-100 ring-amber-300/20",
	resulted: "bg-teal-300/10 text-teal-100 ring-teal-300/20",
	settled: "bg-violet-300/10 text-violet-100 ring-violet-300/20",
};
