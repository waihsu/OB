export type DrawStatus =
	| "cancelled"
	| "closed"
	| "draft"
	| "open"
	| "result_pending_review"
	| "resulted"
	| "settled";

export type DrawGameType = "three_d" | "two_d";

export type BetStatus = "cancelled" | "lost" | "pending" | "won";

export type PaginationFilters = {
	limit?: number;
	offset?: number;
};

export type PlayerProfile = {
	email: string;
	emailVerified: boolean;
	name: string;
	userId: string;
	walletBalance: number | null;
};

export type PlayerSecuritySummary = {
	email: string;
	emailVerified: boolean;
	hasPassword: boolean;
	linkedProviders: string[];
	updatedAt: string;
};

export type UpdatePlayerProfileInput = {
	name: string;
};

export type ChangePlayerPasswordInput = {
	currentPassword: string;
	newPassword: string;
};

export type ChangePlayerPasswordResult = {
	changed: boolean;
};

export type PlayerSession = {
	createdAt: string;
	expiresAt: string;
	id: string;
	ipAddress: string | null;
	isCurrent: boolean;
	updatedAt: string;
	userAgent: string | null;
};

export type RevokeOtherSessionsResult = {
	revokedCount: number;
};

export type Draw = {
	closeAt: string;
	createdAt: string;
	createdByUserId: string | null;
	gameType: DrawGameType;
	id: string;
	name: string;
	openAt: string;
	result: string | null;
	resultConfirmedAt: string | null;
	resultConfirmedByUserId: string | null;
	resultProposedAt: string | null;
	resultProposedByUserId: string | null;
	settledAt: string | null;
	status: DrawStatus;
	updatedAt: string;
};

export type ThaiStockResult = {
	open_time: string;
	set: string;
	twod: string;
	value: string;
};

export type ThaiStockLive = {
	live: {
		set: string;
		time: string;
		twod: string;
		value: string;
	};
	result: ThaiStockResult[];
};

export type Bet = {
	amount: number;
	cancelledAt: string | null;
	cancelledByUserId: string | null;
	createdAt: string;
	drawId: string;
	id: string;
	number: string;
	odds: number;
	payout: number;
	placedByUserId: string | null;
	status: BetStatus;
	updatedAt: string;
	userId: string;
};

export type DrawFilters = PaginationFilters;

export type BetFilters = PaginationFilters & {
	dateFrom?: string;
	dateTo?: string;
	drawId?: string;
	status?: BetStatus;
};

export type LedgerFilters = PaginationFilters;

export type WalletRequestFilters = PaginationFilters;

export type LedgerEntry = {
	amount: number;
	balanceAfter: number;
	createdAt: string;
	createdByUserId: string | null;
	id: string;
	note: string | null;
	referenceId: string;
	referenceType: string;
	type: string;
	userId: string;
};

export type PlaceBetInput = {
	amount: number;
	drawId: string;
	idempotencyKey?: string;
	number: string;
};

export type PlaceBetsInput = {
	amount: number;
	drawId: string;
	idempotencyKey?: string;
	numbers: string[];
};

export type PlayerHomeDashboard = {
	player: PlayerProfile;
	draws: Draw[];
	pendingBets: Bet[];
	recentBets: Bet[];
	summary: {
		pendingStake: number;
		potentialPayout: number;
		todayTicketCount: number;
		wonTicketCount: number;
	};
	thaiStockLive: ThaiStockLive;
};

export type BetWriteResult = {
	bet: Bet;
	idempotent?: boolean;
	ledgerEntry: LedgerEntry;
	wallet: {
		balance: number;
		userId: string;
	};
};

export type CancelBetResult = {
	bet: Bet;
	cancellationFee: number;
	cancellationFeePercent: number;
	ledgerEntry: LedgerEntry;
	refundAmount: number;
	wallet: { balance: number; userId: string };
};

export type BetBatchWriteResult = {
	entries: BetWriteResult[];
	idempotent?: boolean;
	wallet: {
		balance: number;
		userId: string;
	};
};

export type BetLimitConfig = {
	createdAt: string | null;
	defaultOdds: number;
	gameType: DrawGameType;
	id: string | null;
	isActive: boolean;
	maxBet: number;
	minBet: number;
	perNumberCap: number;
	updatedAt: string | null;
};

export type BetNumberLimitConfig = {
	createdAt: string | null;
	effectiveMaxBet?: number;
	effectivePerNumberCap?: number;
	id: string | null;
	isBlocked: boolean;
	isActive: boolean;
	maxBet?: number | null;
	pendingStake?: number;
	perNumberCap?: number | null;
	number: string;
	remainingStake?: number;
	updatedAt: string | null;
};

export type WalletRequestStatus =
	| "approved"
	| "cancelled"
	| "pending"
	| "rejected";

export type WalletRequestType = "deposit" | "withdrawal";
export type WalletPaymentMethod = "cash" | "kpay" | "wavepay";

export type PaymentAccount = {
	accountName: string;
	enabled: boolean;
	id: string;
	instructions: string;
	label: string;
	method: Exclude<WalletPaymentMethod, "cash">;
	phone: string;
};

export type PaymentAccounts = {
	accounts: PaymentAccount[];
};

export type WalletTransactionLimits = {
	betCancelFeePercent: number;
	depositDailyMax: number;
	depositMax: number;
	depositMin: number;
	withdrawalDailyMax: number;
	withdrawalMax: number;
	withdrawalMin: number;
};

export type WalletRequest = {
	amount: number;
	createdAt: string;
	id: string;
	idempotent?: boolean;
	paymentAccountId: string | null;
	note: string | null;
	paymentAccountName: string | null;
	paymentMethod: WalletPaymentMethod;
	paymentPhone: string | null;
	paymentProofUrl: string | null;
	paymentReference: string | null;
	reviewNote: string | null;
	reviewedAt: string | null;
	reviewedByUserId: string | null;
	senderAccountName: string | null;
	senderPhone: string | null;
	status: WalletRequestStatus;
	type: WalletRequestType;
	updatedAt: string;
	userId: string;
};

export type CreateWalletRequestInput = {
	amount: number;
	idempotencyKey?: string;
	note?: string;
	paymentAccountId?: string;
	paymentAccountName?: string;
	paymentMethod: WalletPaymentMethod;
	paymentPhone?: string;
	paymentProofKey?: string;
	paymentReference?: string;
	senderAccountName?: string;
	senderPhone?: string;
	type: WalletRequestType;
};

export type SupportChatThread = {
	closedAt?: string | null;
	closedByUserId?: string | null;
	createdAt: string;
	id: string;
	lastMessageAt: string;
	playerUserId: string;
	status: "closed" | "open";
	subject: string;
	updatedAt: string;
};

export type SupportChatMessage = {
	body: string;
	createdAt: string;
	id: string;
	senderKind: "admin" | "player";
	senderName: string | null;
	senderUserId: string | null;
	threadId: string;
};

export type PlayerSupportChat = {
	messages: SupportChatMessage[];
	thread: SupportChatThread | null;
};

export type SendSupportMessageInput = {
	body: string;
};

export type SendSupportMessageResult = {
	message: SupportChatMessage;
	thread: SupportChatThread;
};
