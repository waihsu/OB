import type { BetStatus, DrawStatus } from "@/entities/operations/types";

export const statusClass: Record<BetStatus, string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	lost: "bg-slate-50 text-slate-700 ring-slate-600/20",
	pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
	won: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export const drawStatusClass: Record<DrawStatus | "unknown", string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-50 text-slate-700 ring-slate-600/20",
	draft: "bg-amber-50 text-amber-700 ring-amber-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	resulted: "bg-blue-50 text-blue-700 ring-blue-600/20",
	settled: "bg-violet-50 text-violet-700 ring-violet-600/20",
	unknown: "bg-slate-50 text-slate-700 ring-slate-600/20",
};
