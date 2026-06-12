import { createContext, useContext } from "react";

export type ToastTone = "error" | "success" | "info";

export type ToastInput = {
	message?: string;
	title: string;
	tone?: ToastTone;
};

export type ToastContextValue = {
	showToast: (input: ToastInput) => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = () => {
	const value = useContext(ToastContext);

	if (!value) {
		throw new Error("useToast must be used within ToastProvider");
	}

	return value;
};
