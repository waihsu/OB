import type { ComponentType } from "react";

export function DetailMetricCard({
	icon: Icon,
	label,
	value,
}: {
	icon: ComponentType<{ className?: string }>;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-sm border bg-card px-3 py-2 shadow-sm">
			<div className="flex items-center justify-between gap-3">
				<div className="truncate text-xs text-muted-foreground">{label}</div>
				<Icon className="size-4 shrink-0 text-muted-foreground" />
			</div>
			<div className="mt-1 font-mono text-xl font-semibold">{value}</div>
		</div>
	);
}
