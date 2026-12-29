import type { ComponentProps, ReactNode } from "react";
import { useId, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useModalFocus } from "@/hooks/use-modal-focus";

type ButtonProps = ComponentProps<typeof Button>;

export function ConfirmDialog({
	cancelLabel = "Cancel",
	confirmLabel = "Confirm",
	description,
	isBusy,
	onCancel,
	onConfirm,
	open,
	title,
}: {
	cancelLabel?: string;
	confirmLabel?: string;
	description: ReactNode;
	isBusy?: boolean;
	onCancel: () => void;
	onConfirm: () => void;
	open: boolean;
	title: string;
}) {
	const onCancelRef = useRef(onCancel);
	const ids = useId();
	onCancelRef.current = onCancel;
	const dialogRef = useModalFocus({
		initialFocusSelector: "[data-dialog-initial-focus]",
		onEscape: isBusy ? undefined : () => onCancelRef.current(),
		open,
	});

	if (!open) {
		return null;
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
			<div
				aria-modal="true"
				aria-labelledby={`${ids}-title`}
				aria-describedby={`${ids}-description`}
				className="w-full max-w-md rounded-md border bg-background shadow-lg"
				ref={dialogRef}
				role="alertdialog"
				tabIndex={-1}
			>
				<div className="flex items-start gap-3 border-b p-4">
					<div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700">
						<AlertTriangle className="size-5" />
					</div>
					<div>
						<h2 className="text-sm font-semibold" id={`${ids}-title`}>{title}</h2>
						<div className="mt-1 text-sm text-muted-foreground" id={`${ids}-description`}>
							{description}
						</div>
					</div>
				</div>
				<div className="flex justify-end gap-2 p-4">
					<Button
						data-dialog-initial-focus="true"
						disabled={isBusy}
						onClick={onCancel}
						type="button"
						variant="outline"
					>
						{cancelLabel}
					</Button>
					<Button disabled={isBusy} onClick={onConfirm} type="button">
						{confirmLabel}
					</Button>
				</div>
			</div>
		</div>
	);
}

export function ConfirmActionButton({
	cancelLabel,
	children,
	confirmLabel,
	description,
	disabled,
	isBusy,
	onConfirm,
	title,
	...buttonProps
}: Omit<ButtonProps, "onClick"> & {
	cancelLabel?: string;
	confirmLabel?: string;
	description: ReactNode;
	isBusy?: boolean;
	onConfirm: () => void;
	title: string;
}) {
	const [open, setOpen] = useState(false);

	return (
		<>
			<Button
				{...buttonProps}
				disabled={disabled || isBusy}
				onClick={() => setOpen(true)}
				type="button"
			>
				{children}
			</Button>
			<ConfirmDialog
				cancelLabel={cancelLabel}
				confirmLabel={confirmLabel}
				description={description}
				isBusy={isBusy}
				onCancel={() => setOpen(false)}
				onConfirm={() => {
					setOpen(false);
					onConfirm();
				}}
				open={open}
				title={title}
			/>
		</>
	);
}
