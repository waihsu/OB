import type { Wallet } from "lucide-react";

export function DrawMetric({
	icon: Icon,
	label,
	value,
}: {
	icon: typeof Wallet;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-lg border border-white/10 bg-slate-950/28 p-3">
			<div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
				<span>{label}</span>
				<Icon className="size-4" />
			</div>
			<div className="numeric mt-2 text-sm font-semibold text-foreground">
				{value}
			</div>
		</div>
	);
}
