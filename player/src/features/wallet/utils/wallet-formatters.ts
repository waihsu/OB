import type { PaymentAccount, WalletPaymentMethod, WalletRequest } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { formatPlayerDateTime } from "@/shared/lib/date-formatters";

export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const normalizePaymentReferenceLast6 = (value: string) =>
	value.replace(/\D/g, "").slice(0, 6);

export const isPaymentReferenceLast6 = (value: string) =>
	/^\d{6}$/.test(value);

export const createClientIdempotencyKey = () =>
	typeof crypto !== "undefined" && "randomUUID" in crypto
		? crypto.randomUUID()
		: `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const formatDateTime = (value: string, language?: string) =>
	formatPlayerDateTime(value, language);

export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

export const statusClass = (status: WalletRequest["status"]) => {
	switch (status) {
		case "approved":
			return "text-emerald-200";
		case "cancelled":
		case "rejected":
			return "text-rose-200";
		case "pending":
			return "text-amber-200";
	}
};

export const paymentMethodLabel = (method: WalletPaymentMethod) => {
	switch (method) {
		case "cash":
			return "Cash";
		case "kpay":
			return "KPay";
		case "wavepay":
			return "WavePay";
	}
};

export const isPaymentAccountReady = (account: PaymentAccount | undefined) =>
	Boolean(account?.enabled && account.accountName.trim() && account.phone.trim());

export const paymentAccountLabel = (account: PaymentAccount) =>
	account.label || `${paymentMethodLabel(account.method)} ${account.phone}`;
