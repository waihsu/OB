import type { ComponentProps, ReactNode } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
	const [mounted, setMounted] = useState(false);
	const reduceMotion = useReducedMotion();

	useEffect(() => {
		setMounted(true);
	}, []);

	if (!mounted || typeof document === "undefined") {
		return null;
	}

	return createPortal(
		<AnimatePresence>
			{open ? (
				<motion.div
					animate={{ opacity: 1 }}
					className="fixed inset-0 z-[100] flex min-h-dvh items-start justify-center overflow-y-auto bg-black/55 p-4 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center"
					exit={{ opacity: 0 }}
					initial={reduceMotion ? false : { opacity: 0 }}
					transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
				>
					<motion.div
						animate={{ opacity: 1, scale: 1, y: 0 }}
						aria-modal="true"
						className="premium-card my-auto w-full max-w-md overflow-hidden shadow-soft"
						exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98, y: 8 }}
						initial={reduceMotion ? false : { opacity: 0, scale: 0.98, y: 8 }}
						role="dialog"
						transition={{
							duration: reduceMotion ? 0 : 0.22,
							ease: [0.2, 0.8, 0.2, 1],
						}}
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
					</motion.div>
				</motion.div>
			) : null}
		</AnimatePresence>,
		document.body,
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
