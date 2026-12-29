import type {
	PaymentAccount,
	PaymentAccounts,
	WalletPaymentMethod,
} from "@/entities/operations/types";

export const emptyPaymentAccounts: PaymentAccounts = { accounts: [] };

export const createPaymentAccountDraft = (
	method: Exclude<WalletPaymentMethod, "cash"> = "kpay",
): PaymentAccount => ({
	accountName: "",
	enabled: true,
	id: crypto.randomUUID(),
	instructions: "",
	label: method === "kpay" ? "KPay main" : "WavePay main",
	method,
	phone: "",
});
