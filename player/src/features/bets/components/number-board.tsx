import { numberGrid } from "../utils/number-grid";

export function NumberBoard({
	recentNumbers,
	selectedNumbers,
	onToggleNumber,
}: {
	recentNumbers: string[];
	selectedNumbers: string[];
	onToggleNumber: (value: string) => void;
}) {
	const favoriteNumbers = ["07", "11", "22", "77"];
	const suggestedNumbers = ["09", "18", "27", "36"];
	const quickNumbers = [...favoriteNumbers, ...recentNumbers, ...suggestedNumbers]
		.filter((value, index, values) => values.indexOf(value) === index)
		.slice(0, 12);

	return (
		<div className="mt-5 space-y-2">
			<div className="flex items-center justify-between gap-3">
				<div>
					<div className="text-sm font-semibold">Number board</div>
					<div className="text-xs text-muted-foreground">Tap any number from 00 to 99.</div>
				</div>
				<div className="text-sm font-semibold text-muted-foreground">
					{selectedNumbers.length} selected
				</div>
			</div>
			<div className="flex flex-wrap gap-2">
				{quickNumbers.map((value) => (
					<button
						className={[
							"inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition",
							selectedNumbers.includes(value)
								? "border-emerald-300 bg-emerald-400 text-slate-950"
								: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
						].join(" ")}
						key={value}
						onClick={() => onToggleNumber(value)}
						type="button"
					>
						{value}
					</button>
				))}
			</div>
			<div className="grid grid-cols-5 gap-1.5 min-[380px]:gap-2 sm:grid-cols-10">
				{numberGrid.map((value) => {
					const selected = selectedNumbers.includes(value);
					return (
						<button
							className={["number-tile", selected ? "number-tile-selected" : ""].join(" ")}
							key={value}
							onClick={() => onToggleNumber(value)}
							type="button"
						>
							{value}
						</button>
					);
				})}
			</div>
		</div>
	);
}
