import type { Draw, DrawStatus } from "@/entities/operations/types";

export const isExpiredOpenDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) <= now;

export const displayStatus = (draw: Draw): DrawStatus =>
	isExpiredOpenDraw(draw) ? "closed" : draw.status;

export const statusClass: Record<DrawStatus, string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-50 text-slate-700 ring-slate-600/20",
	draft: "bg-amber-50 text-amber-700 ring-amber-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	resulted: "bg-blue-50 text-blue-700 ring-blue-600/20",
	settled: "bg-violet-50 text-violet-700 ring-violet-600/20",
};
