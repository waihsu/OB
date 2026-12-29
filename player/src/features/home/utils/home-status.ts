import type { Bet, DrawStatus } from "@/entities/operations/types";

export const statusClass: Record<DrawStatus | Bet["status"], string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-100 text-slate-700 ring-slate-600/20",
	draft: "bg-slate-100 text-slate-700 ring-slate-600/20",
	lost: "bg-slate-100 text-slate-700 ring-slate-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
	result_pending_review: "bg-amber-50 text-amber-800 ring-amber-600/20",
	resulted: "bg-cyan-50 text-cyan-700 ring-cyan-600/20",
	settled: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	won: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};
