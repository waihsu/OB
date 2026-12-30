import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SegmentedOption<TValue extends string> = {
	label: ReactNode;
	value: TValue;
};

export function Segmented<TValue extends string>({
	className,
	label,
	onChange,
	options,
	value,
}: {
	className?: string;
	label: string;
	onChange: (value: TValue) => void;
	options: Array<SegmentedOption<TValue>>;
	value: TValue;
}) {
	return (
		<div aria-label={label} className={cn("ob-segmented", className)} role="group">
			{options.map((option) => {
				const selected = option.value === value;
				return (
					<button
						aria-pressed={selected}
						className={cn("ob-segmented-option", selected && "ob-segmented-option-selected")}
						key={option.value}
						onClick={() => onChange(option.value)}
						type="button"
					>
						{option.label}
					</button>
				);
			})}
		</div>
	);
}
