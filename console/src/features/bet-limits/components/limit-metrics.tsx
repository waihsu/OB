import { ShieldCheck, type LucideIcon } from "lucide-react";
import type { BetLimitConfig } from "@/entities/operations/types";
import { formatAmount } from "../utils/limit-formatters";

export function LimitMetric({
	detail,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	icon: LucideIcon;
	label: string;
	tone?: "danger" | "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		danger: "border-rose-300/25 bg-rose-300/8 text-rose-100",
		neutral: "border-white/10 bg-white/5 text-sky-100",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/25 bg-rose-300/12 text-rose-200",
		neutral: "border-white/10 bg-white/7 text-sky-200",
		success: "border-emerald-300/25 bg-emerald-300/12 text-emerald-200",
		warning: "border-amber-300/25 bg-amber-300/14 text-amber-200",
	}[tone];

	return (
		<div
			className={`rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="truncate text-xs text-muted-foreground">{label}</div>
					<div className="ops-value font-semibold">{value}</div>
					{detail ? (
						<div className="truncate text-[10px] text-muted-foreground">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
			</div>
		</div>
	);
}

export function SummaryStrip({ limit }: { limit: BetLimitConfig }) {
	const payoutCeiling = limit.maxBet * limit.defaultOdds;
	const capMultiple = Math.max(1, Math.floor(limit.perNumberCap / limit.maxBet));

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Bet guardrails</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(limit.maxBet)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Maximum stake per ticket, number exposure cap, and default payout odds for new 2D and 3D bets.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Min</div>
							<div className="ops-value mt-1">{formatAmount(limit.minBet)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Odds</div>
							<div className="ops-value mt-1">x{limit.defaultOdds}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Cap slots</div>
							<div className="ops-value mt-1">{capMultiple}</div>
						</div>
					</div>
				</div>
			</div>
			<div className="rounded-sm border border-emerald-300/20 bg-emerald-300/8 p-4">
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<ShieldCheck className="size-5 text-emerald-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">New bets apply immediately</div>
						<div className="mt-1 text-xs text-muted-foreground">
							One max bet can create up to {formatAmount(payoutCeiling)} payout exposure at current odds.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
