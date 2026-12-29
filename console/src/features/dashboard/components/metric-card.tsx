import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export function MetricCard({
	detail,
	href,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	href?: string;
	icon: LucideIcon;
	label: string;
	tone?: "danger" | "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		danger: "border-rose-300/20 bg-rose-300/[0.045] text-rose-100",
		neutral: "border-border bg-card text-foreground",
		success: "border-emerald-300/20 bg-emerald-300/[0.045] text-emerald-100",
		warning: "border-amber-300/20 bg-amber-300/[0.05] text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/20 bg-rose-300/10 text-rose-200",
		neutral: "border-border bg-secondary/70 text-muted-foreground",
		success: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200",
		warning: "border-amber-300/20 bg-amber-300/10 text-amber-200",
	}[tone];
	const content = (
		<div
			className={`group rounded-xl border px-4 py-3.5 transition-colors hover:border-white/20 hover:bg-secondary/75 ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="line-clamp-2 min-h-9 text-xs leading-4 text-muted-foreground sm:text-sm">{label}</div>
					<div className="ops-value font-semibold tracking-[-0.02em]">{value}</div>
					{detail ? (
						<div className="line-clamp-2 text-[11px] leading-4 text-muted-foreground sm:text-xs">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-9 shrink-0 items-center justify-center rounded-lg border ${iconClass}`}
				>
					<Icon aria-hidden="true" className="size-[17px]" strokeWidth={1.8} />
				</div>
			</div>
		</div>
	);

	if (!href) {
		return content;
	}

	return (
		<Link
		className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			to={href}
		>
			{content}
		</Link>
	);
}
