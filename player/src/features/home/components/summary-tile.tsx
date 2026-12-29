export function SummaryTile({
	label,
	value,
}: {
	label: string;
	value: string;
}) {
	return (
		<div className="market-strip summary-tile min-w-0 p-3">
			<div className="truncate text-xs text-white/60">{label}</div>
			<div className="type-title numeric mt-1 font-semibold">{value}</div>
		</div>
	);
}
