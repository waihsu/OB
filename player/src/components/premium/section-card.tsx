import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export function SectionCard({
	action,
	children,
	className,
	description,
	eyebrow,
	title,
}: {
	action?: ReactNode;
	children: ReactNode;
	className?: string;
	description?: string;
	eyebrow: string;
	title: string;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<motion.section
			className={cn("premium-system-card overflow-hidden", className)}
			whileHover={reduceMotion ? undefined : { y: -2 }}
		>
			<div className="premium-system-card-header">
				<div className="min-w-0">
					<div className="premium-system-eyebrow">{eyebrow}</div>
					<h2 className="mt-1 text-xl font-semibold leading-tight text-foreground">
						{title}
					</h2>
					{description ? (
						<p className="mt-1 text-sm font-medium text-muted-foreground">
							{description}
						</p>
					) : null}
				</div>
				{action ? <div className="shrink-0">{action}</div> : null}
			</div>
			{children}
		</motion.section>
	);
}
