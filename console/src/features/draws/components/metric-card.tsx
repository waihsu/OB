import { Clock3 } from "lucide-react";

export function MetricCard({
	className = "",
	icon: Icon,
	label,
	value,
}: {
	className?: string;
	icon?: typeof Clock3;
	label: string;
	value: string;
}) {
	return (
		<div className={["ops-metric", className].join(" ")}>
			<div className="flex items-center justify-between gap-3">
				<div className="text-xs text-muted-foreground">{label}</div>
				{Icon ? <Icon className="size-4 text-muted-foreground" /> : null}
			</div>
			<div className="ops-value mt-1">{value}</div>
		</div>
	);
}
