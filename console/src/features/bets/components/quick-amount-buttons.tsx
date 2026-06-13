import { formatAmount } from "../utils/bet-formatters";

export function QuickAmountButtons({
	amount,
	disabled,
	onChange,
}: {
	amount: string;
	disabled: boolean;
	onChange: (value: string) => void;
}) {
	return (
		<div className="flex flex-wrap gap-2 border-t border-white/10 px-4 py-2.5">
			{[1000, 5000, 10_000, 50_000].map((quickAmount) => (
				<button
					className={[
						"h-8 rounded-sm border px-3 text-sm font-semibold transition",
						amount === String(quickAmount)
							? "border-secondary/70 bg-secondary text-secondary-foreground"
							: "border-white/10 bg-white/6 text-muted-foreground hover:bg-white/10 hover:text-foreground",
					].join(" ")}
					disabled={disabled}
					key={quickAmount}
					onClick={() => onChange(String(quickAmount))}
					type="button"
				>
					{formatAmount(quickAmount)}
				</button>
			))}
		</div>
	);
}
