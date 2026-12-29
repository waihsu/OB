import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { PremiumTone } from "./stat-tile";

export function ListRow({
	className,
	icon,
	iconNode,
	navigable = false,
	subtitle,
	title,
	tone = "default",
	trailing,
}: {
	className?: string;
	icon?: LucideIcon;
	iconNode?: ReactNode;
	navigable?: boolean;
	subtitle?: ReactNode;
	title: ReactNode;
	tone?: PremiumTone;
	trailing?: ReactNode;
}) {
	const Icon = icon;
	const reduceMotion = useReducedMotion();

	return (
		<motion.div
			className={cn("premium-list-row group", className)}
			whileHover={navigable && !reduceMotion ? { y: -1 } : undefined}
		>
			<div className={cn("premium-icon-box", `premium-tone-${tone}`)} aria-hidden="true">
				{iconNode ?? (Icon ? <Icon className="size-5" /> : null)}
			</div>
			<div className="min-w-0 flex-1">
				<div className="truncate text-sm font-semibold text-foreground">{title}</div>
				{subtitle ? (
					<div className="mt-1 truncate text-[13px] font-medium text-muted-foreground">
						{subtitle}
					</div>
				) : null}
			</div>
			{trailing ?? (navigable ? (
				<ChevronRight className="size-5 shrink-0 text-muted-foreground transition duration-200 group-hover:translate-x-1 group-hover:text-primary" />
			) : null)}
		</motion.div>
	);
}
