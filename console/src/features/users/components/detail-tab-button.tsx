import type { ReactNode } from "react";

export function DetailTabButton({
	active,
	children,
	onClick,
}: {
	active: boolean;
	children: ReactNode;
	onClick: () => void;
}) {
	return (
		<button
			className={`h-8 rounded-sm px-3 text-sm font-medium transition-colors ${
				active
					? "bg-primary text-primary-foreground"
					: "text-muted-foreground hover:bg-muted hover:text-foreground"
			}`}
			onClick={onClick}
			type="button"
		>
			{children}
		</button>
	);
}
