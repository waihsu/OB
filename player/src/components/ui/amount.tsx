import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const amountFormatter = new Intl.NumberFormat("en-US", {
	maximumFractionDigits: 2,
});

export function Amount({
	className,
	unit,
	value,
}: {
	className?: string;
	unit?: ReactNode;
	value: number | null | undefined;
}) {
	return (
		<span className={cn("ob-amount", className)}>
			<span className="ob-amount-value" dir="ltr">
				{value == null || !Number.isFinite(value) ? "—" : amountFormatter.format(value)}
			</span>
			{unit ? <span className="ob-amount-unit">{unit}</span> : null}
		</span>
	);
}
