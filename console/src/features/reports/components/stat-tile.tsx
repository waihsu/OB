export function StatTile({
	detail,
	label,
	value,
}: {
	detail?: string;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-sm border border-white/10 bg-white/[0.035] px-3 py-3">
			<div className="text-xs uppercase text-muted-foreground">{label}</div>
			<div className="ops-value mt-1 font-semibold">{value}</div>
			{detail ? (
				<div className="mt-1 text-xs text-muted-foreground">{detail}</div>
			) : null}
		</div>
	);
}
