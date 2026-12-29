import type { ReactNode } from "react";

export function DetailPanel({
	action,
	children,
	title,
}: {
	action?: ReactNode;
	children: ReactNode;
	title: string;
}) {
	return (
		<section className="rounded-md border bg-card shadow-sm">
			<div className="flex items-center justify-between gap-3 border-b px-3 py-2">
				<h2 className="text-sm font-semibold">{title}</h2>
				{action}
			</div>
			<div className="p-3">{children}</div>
		</section>
	);
}
