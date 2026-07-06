import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ToastContext } from "./toast-context";
import type { ToastInput, ToastTone } from "./toast-context";

type Toast = {
	id: string;
	message: string;
	tone: ToastTone;
	title: string;
};

const toneClass: Record<ToastTone, string> = {
	error: "border-destructive/35 bg-destructive/12 text-rose-100",
	info: "border-sky-300/25 bg-sky-300/12 text-sky-100",
	success: "border-emerald-300/30 bg-emerald-300/12 text-emerald-100",
};

const toneIcon: Record<ToastTone, typeof CheckCircle2> = {
	error: XCircle,
	info: Info,
	success: CheckCircle2,
};

export function ToastProvider({ children }: { children: ReactNode }) {
	const { t } = useTranslation();
	const [toasts, setToasts] = useState<Toast[]>([]);

	const dismiss = useCallback((id: string) => {
		setToasts((current) => current.filter((toast) => toast.id !== id));
	}, []);

	const showToast = useCallback(
		(input: ToastInput) => {
			const id = crypto.randomUUID();
			const toast = {
				id,
				message: input.message ?? "",
				tone: input.tone ?? "info",
				title: input.title,
			} satisfies Toast;

			setToasts((current) => [toast, ...current].slice(0, 4));
			window.setTimeout(() => dismiss(id), 4_000);
		},
		[dismiss],
	);

	const value = useMemo(() => ({ showToast }), [showToast]);

	return (
		<ToastContext.Provider value={value}>
			{children}
			<div className="fixed inset-x-3 top-3 z-[70] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:top-4 sm:w-[min(420px,calc(100vw-2rem))]">
				{toasts.map((toast) => {
					const Icon = toneIcon[toast.tone];

					return (
						<div
							className={`toast-card premium-panel p-3 shadow-soft ${toneClass[toast.tone]}`}
							key={toast.id}
						>
							<div className="flex items-start gap-3">
								<div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
									<Icon className="size-4" />
								</div>
								<div className="min-w-0 flex-1">
									<div className="text-sm font-semibold">{toast.title}</div>
									{toast.message ? (
										<div className="mt-1 text-sm text-white/72">
											{toast.message}
										</div>
									) : null}
								</div>
								<Button
									aria-label={t("actions.dismissNotification")}
									className="size-8 shrink-0"
									onClick={() => dismiss(toast.id)}
									size="icon"
									type="button"
									variant="ghost"
								>
									<X className="size-4" />
								</Button>
							</div>
						</div>
					);
				})}
			</div>
		</ToastContext.Provider>
	);
}
