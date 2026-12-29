import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type SegmentedOption<TValue extends string> = {
	badge?: ReactNode;
	label: ReactNode;
	value: TValue;
};

export function SegmentedControl<TValue extends string>({
	className,
	layoutId = "premium-segmented-active",
	onChange,
	options,
	value,
}: {
	className?: string;
	layoutId?: string;
	onChange: (value: TValue) => void;
	options: Array<SegmentedOption<TValue>>;
	value: TValue;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<div className={cn("premium-segmented-control", className)} role="tablist">
			{options.map((option) => {
				const active = option.value === value;

				return (
					<button
						aria-selected={active}
						className={cn("premium-segmented-option", active && "premium-segmented-option-active")}
						key={option.value}
						onClick={() => onChange(option.value)}
						role="tab"
						type="button"
					>
						{active ? (
							<motion.span
								className="premium-segmented-indicator"
								layoutId={layoutId}
								transition={reduceMotion ? { duration: 0 } : undefined}
							/>
						) : null}
						<span className="relative z-10 truncate">{option.label}</span>
						{option.badge ? <span className="premium-segmented-badge">{option.badge}</span> : null}
					</button>
				);
			})}
		</div>
	);
}
