import { useEffect, useRef } from "react";

export function useModalFocus({
	initialFocusSelector = "[data-dialog-initial-focus]",
	onEscape,
	open,
}: {
	initialFocusSelector?: string;
	onEscape?: () => void;
	open: boolean;
}) {
	const dialogRef = useRef<HTMLDivElement>(null);
	const onEscapeRef = useRef(onEscape);
	onEscapeRef.current = onEscape;

	useEffect(() => {
		if (!open) return;

		const previouslyFocused = document.activeElement as HTMLElement | null;
		const previousBodyOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const initialTarget = dialogRef.current?.querySelector<HTMLElement>(initialFocusSelector);
		(initialTarget ?? dialogRef.current)?.focus();

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape" && onEscapeRef.current) {
				event.preventDefault();
				onEscapeRef.current();
				return;
			}
			if (event.key !== "Tab") return;

			const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
				'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
			);
			if (!focusable?.length) {
				event.preventDefault();
				dialogRef.current?.focus();
				return;
			}

			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		};

		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("keydown", handleKeyDown);
			document.body.style.overflow = previousBodyOverflow;
			previouslyFocused?.focus();
		};
	}, [initialFocusSelector, open]);

	return dialogRef;
}
