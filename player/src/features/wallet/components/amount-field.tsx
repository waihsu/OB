import { formatAmount } from "../utils/wallet-formatters";

export function AmountField({
	amount,
	disabled,
	onChange,
}: {
	amount: string;
	disabled: boolean;
	onChange: (amount: string) => void;
}) {
	return (
		<>
			<label className="space-y-2">
				<span className="text-sm font-medium">Amount</span>
				<input
					className="input-premium"
					disabled={disabled}
					min={1}
					onChange={(event) => onChange(event.target.value)}
					required
					type="number"
					value={amount}
				/>
			</label>
			<div className="flex flex-wrap gap-2">
				{[1000, 5000, 10_000, 50_000].map((quickAmount) => (
					<button
						className={[
							"inline-flex h-9 min-w-[84px] items-center rounded-lg border px-3 text-sm font-semibold transition justify-center",
							amount === String(quickAmount)
								? "border-emerald-300 bg-emerald-400 text-slate-950"
								: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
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
		</>
	);
}
