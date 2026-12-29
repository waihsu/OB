import type {
	PaymentAccount,
	WalletPaymentMethod,
} from "@/entities/operations/types";

export type GroupedPaymentAccounts = [
	Exclude<WalletPaymentMethod, "cash">,
	PaymentAccount[],
][];
