import type { ReactNode } from "react";

export function Panel({
	children,
	description,
	title,
}: {
	children: ReactNode;
	description: string;
	title: string;
}) {
	return (
		<section className="ops-card overflow-hidden">
			<div className="border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{title}</h2>
				<div className="mt-1 text-xs text-muted-foreground">{description}</div>
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}
