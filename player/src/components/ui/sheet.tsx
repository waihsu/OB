import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./button";

export function Sheet({
	children,
	closeLabel,
	description,
	onOpenChange,
	open,
	footer,
	className,
	title,
}: {
	children: ReactNode;
	closeLabel: string;
	description?: string;
	onOpenChange: (open: boolean) => void;
	open: boolean;
	footer?: ReactNode;
	className?: string;
	title: string;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	}, [open]);

	return (
		<dialog
			aria-describedby={description ? descriptionId : undefined}
			aria-labelledby={titleId}
			className={["ob-sheet", className].filter(Boolean).join(" ")}
			onCancel={(event) => {
				event.preventDefault();
				onOpenChange(false);
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) onOpenChange(false);
			}}
			onClose={() => onOpenChange(false)}
			ref={dialogRef}
		>
			<div className="ob-sheet-panel">
				<header className="ob-sheet-header">
					<div className="min-w-0">
						<h2 className="ob-sheet-title" id={titleId}>{title}</h2>
						{description ? <p className="ob-sheet-description" id={descriptionId}>{description}</p> : null}
					</div>
					<Button
						aria-label={closeLabel}
						className="ob-sheet-close"
						onClick={() => onOpenChange(false)}
						size="icon"
						type="button"
						variant="ghost"
					>
						<X aria-hidden="true" />
					</Button>
				</header>
				<div className="ob-sheet-content">{children}</div>
				{footer ? <div className="ob-sheet-footer">{footer}</div> : null}
			</div>
		</dialog>
	);
}
