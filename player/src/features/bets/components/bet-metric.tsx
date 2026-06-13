export function BetMetric({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border border-white/10 bg-slate-950/24 px-3 py-2">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="numeric mt-1 font-semibold">{value}</div>
		</div>
	);
}
