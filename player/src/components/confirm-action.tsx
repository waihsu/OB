import type { ComponentProps, ReactNode } from "react";
import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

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
	if (!open) {
		return null;
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
			<div
				aria-modal="true"
				className="premium-card w-full max-w-md overflow-hidden shadow-soft"
				role="dialog"
			>
				<div className="premium-card-header flex items-start gap-3 p-4">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-amber-300/25 bg-amber-300/12 text-amber-100">
						<AlertTriangle className="size-5" />
					</div>
					<div>
						<h2 className="text-sm font-semibold text-foreground">{title}</h2>
						<div className="mt-1 text-sm text-muted-foreground">
							{description}
						</div>
					</div>
				</div>
				<div className="flex justify-end gap-2 p-4">
					<Button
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
