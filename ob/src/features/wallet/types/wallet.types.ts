export type WalletRequestType = "deposit" | "withdrawal";
export type PaymentMethod = "kpay" | "wavepay";

export type PaymentAccount = {
	accountName: string;
	enabled: boolean;
	id: string;
	instructions: string;
	label: string;
	method: PaymentMethod;
	phone: string;
};

export type WalletRequest = {
	amount: number;
	createdAt: string;
	id: string;
	paymentAccountName: string | null;
	paymentMethod: "cash" | PaymentMethod;
	paymentReference: string | null;
	reviewNote: string | null;
	status: "approved" | "cancelled" | "pending" | "rejected";
	type: WalletRequestType;
};

export type LedgerEntry = {
	amount: number;
	balanceAfter: number;
	createdAt: string;
	id: string;
	note: string | null;
	referenceType: string;
	type: "bet_debit" | "bet_refund" | "manual_credit" | "manual_debit" | "settlement_credit";
};

export type WalletDashboard = { player?: { walletBalance?: number | null } };

export type WalletProofUpload = {
	key: string;
	name: string;
	url: string;
};

export type WalletOverview = {
	accounts: PaymentAccount[];
	dashboard: WalletDashboard;
	ledger: LedgerEntry[];
	requests: WalletRequest[];
};

export type CreateWalletRequestInput = {
	amount: number;
	idempotencyKey: string;
	note?: string;
	paymentAccountId?: string;
	paymentMethod: PaymentMethod;
	paymentProofKey?: string;
	paymentReference?: string;
	senderAccountName: string;
	senderPhone: string;
	type: WalletRequestType;
};
