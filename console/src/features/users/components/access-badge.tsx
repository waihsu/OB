export function AccessBadge({
	label,
	tone,
}: {
	label: string;
	tone: string;
}) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}
		>
			{label}
		</span>
	);
}
