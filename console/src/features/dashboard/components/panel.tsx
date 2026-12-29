import type { ReactNode } from "react";

export function Panel({
	children,
	subtitle,
	title,
}: {
	children: ReactNode;
	subtitle?: string;
	title: string;
}) {
	return (
		<section className="ops-card min-w-0 overflow-hidden">
			<div className="border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{title}</h2>
				{subtitle ? (
					<div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
				) : null}
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}
