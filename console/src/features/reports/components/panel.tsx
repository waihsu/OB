import type { ReactNode } from "react";

export function Panel({
	action,
	children,
	subtitle,
	title,
}: {
	action?: ReactNode;
	children: ReactNode;
	subtitle?: string;
	title: string;
}) {
	return (
		<section className="ops-card">
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-sm font-semibold">{title}</h2>
					{subtitle ? (
						<div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
					) : null}
				</div>
				{action}
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}
