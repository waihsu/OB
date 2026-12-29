export function BetMetric({ label, value }: { label: string; value: string }) {
	return (
		<div className="metric-tile">
			<div className="text-xs font-medium text-muted-foreground">{label}</div>
			<div className="numeric mt-1 font-semibold text-foreground">{value}</div>
		</div>
	);
}
