import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
	action,
	className,
	description,
	icon: Icon = Inbox,
	title,
}: {
	action?: React.ReactNode;
	className?: string;
	description?: string;
	icon?: LucideIcon;
	title: string;
}) {
	return (
		<div className={cn("premium-empty-state", className)}>
			<div className="premium-empty-icon" aria-hidden="true">
				<Icon className="size-6" />
			</div>
			<div className="text-sm font-semibold text-foreground">{title}</div>
			{description ? (
				<div className="max-w-xs text-center text-[13px] text-muted-foreground">
					{description}
				</div>
			) : null}
			{action ? <div>{action}</div> : null}
		</div>
	);
}
