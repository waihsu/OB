import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Chip({
	children,
	className,
	selected = false,
	...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
	children: ReactNode;
	selected?: boolean;
}) {
	return (
		<button
			aria-pressed={selected}
			className={cn("ob-chip", selected && "ob-chip-selected", className)}
			type="button"
			{...props}
		>
			{children}
		</button>
	);
}
