export type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

export type CreateWalletRequestInput = {
	amount: number;
	idempotencyKey?: string;
	note?: string;
	paymentAccountId?: string;
	paymentAccountName?: string;
	paymentMethod?: "cash" | "kpay" | "wavepay";
	paymentPhone?: string;
	paymentProofUrl?: string;
	paymentReference?: string;
	senderAccountName?: string;
	senderPhone?: string;
	type: "deposit" | "withdrawal";
	userId: string;
};

export type WalletRequestListFilters = {
	limit?: number;
	offset?: number;
	paymentReference?: string;
	status?: "pending" | "approved" | "rejected" | "cancelled";
	type?: "deposit" | "withdrawal";
	userId?: string;
};

export type ReviewWalletRequestInput = {
	decision: "approve" | "reject";
	reviewNote?: string;
};
