export function SelectedNumbers({
	numbers,
	onRemove,
}: {
	numbers: string[];
	onRemove: (value: string) => void;
}) {
	if (numbers.length === 0) {
		return (
			<div className="rounded-lg border border-dashed border-white/15 bg-white/5 px-3 py-4 text-sm text-muted-foreground">
				Selected numbers will appear here.
			</div>
		);
	}

	return (
		<div className="flex flex-wrap gap-2">
			{numbers.map((number) => (
				<button
					className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-400 px-3 text-sm font-semibold text-slate-950 shadow-[0_10px_24px_rgba(16,185,129,0.18)]"
					key={number}
					onClick={() => onRemove(number)}
					type="button"
				>
					<span>{number}</span>
					<span className="text-slate-950/60">x</span>
				</button>
			))}
		</div>
	);
}
