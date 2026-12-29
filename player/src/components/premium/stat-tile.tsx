import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type PremiumTone = "default" | "error" | "info" | "success" | "warning";

export function StatTile({
	className,
	icon: Icon,
	label,
	tone = "default",
	value,
}: {
	className?: string;
	icon: LucideIcon;
	label: string;
	tone?: PremiumTone;
	value: ReactNode;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<motion.div
			className={cn("premium-stat-tile", className)}
			whileHover={reduceMotion ? undefined : { y: -2 }}
		>
			<div className={cn("premium-icon-box", `premium-tone-${tone}`)} aria-hidden="true">
				<Icon className="size-5" />
			</div>
			<div className="min-w-0">
				<div className="premium-system-label truncate">{label}</div>
				<div className="numeric mt-1 truncate text-base font-semibold text-foreground">
					{value}
				</div>
			</div>
		</motion.div>
	);
}
