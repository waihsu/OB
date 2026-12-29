import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type ChipOption<TValue extends string | number> = {
	label: ReactNode;
	value: TValue;
};

export function ChipSelector<TValue extends string | number>({
	className,
	onToggle,
	options,
	selectedValues,
}: {
	className?: string;
	onToggle: (value: TValue) => void;
	options: Array<ChipOption<TValue>>;
	selectedValues: TValue[];
}) {
	const reduceMotion = useReducedMotion();

	return (
		<div className={cn("flex flex-wrap gap-2", className)}>
			{options.map((option) => {
				const selected = selectedValues.includes(option.value);

				return (
					<motion.button
						aria-pressed={selected}
						className={cn("premium-chip", selected && "premium-chip-active")}
						key={String(option.value)}
						onClick={() => onToggle(option.value)}
						type="button"
						whileTap={reduceMotion ? undefined : { scale: 0.95 }}
					>
						{option.label}
					</motion.button>
				);
			})}
		</div>
	);
}
