import { formatAmount } from "../utils/bet-formatters";

export function QuickAmountButtons({
	amount,
	disabled,
	onChange,
	stakeLimits,
}: {
	amount: string;
	disabled: boolean;
	onChange: (value: string) => void;
	stakeLimits?: { maxBet: number; minBet: number };
}) {
	const minBet = stakeLimits?.minBet ?? 1;
	const maxBet = stakeLimits?.maxBet ?? Number.MAX_SAFE_INTEGER;
	const quickAmounts = [...new Set([minBet, 1000, 5000, 10_000, 50_000])]
		.filter((quickAmount) => quickAmount >= minBet && quickAmount <= maxBet)
		.sort((left, right) => left - right);

	return (
		<div className="flex flex-wrap gap-2 border-t border-white/10 px-4 py-2.5">
			{quickAmounts.map((quickAmount) => (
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
