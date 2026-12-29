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

export type UserRole = "admin" | "operator" | "viewer";

export type ProfileStatus = "active" | "inactive" | "suspended";

export type PaginationFilters = {
	limit?: number;
	offset?: number;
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

export type CreateDrawInput = {
	closeAt: string;
	gameType?: DrawGameType;
	name: string;
	openAt: string;
	status?: "draft" | "open";
};

export type SetDrawResultInput = {
	drawId: string;
	result: string;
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

export type ThaiStockSyncResult = {
	created: number;
	draws: Draw[];
	resulted: number;
	skipped: number;
	updated: number;
};

export type DrawFilters = PaginationFilters & {
	status?: DrawStatus;
};

export type SettlementResult = {
	idempotent: boolean;
	losingBets: number;
	totalPayout: number;
	winningBets: number;
};

export type SettlementPreview = {
	drawId: string;
	losingBets: number;
	result: string;
	totalBets: number;
	totalPayout: number;
	winningBets: number;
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

export type BetFilters = PaginationFilters & {
	drawId?: string;
	number?: string;
	status?: BetStatus;
	userId?: string;
};

export type PlaceBetInput = {
	amount: number;
	drawId: string;
	idempotencyKey?: string;
	number: string;
	odds?: number;
	userId: string;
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

export type LedgerEntryType =
	| "bet_debit"
	| "bet_refund"
	| "manual_credit"
	| "manual_debit"
	| "settlement_credit";

export type LedgerFilters = PaginationFilters & {
	referenceId?: string;
	referenceType?: string;
	type?: LedgerEntryType;
	userId?: string;
};

export type WalletAdjustmentInput = {
	amount: number;
	idempotencyKey?: string;
	note?: string;
	type: "credit" | "debit";
	userId: string;
};

export type WalletAdjustmentResult = {
	idempotent?: boolean;
	ledgerEntry: LedgerEntry;
	wallet: {
		balance: number;
		createdAt?: string;
		updatedAt?: string;
		userId: string;
	};
};

export type AuditLog = {
	action: string;
	actorUserId: string | null;
	createdAt: string;
	entityId: string;
	entityType: string;
	id: string;
	ipAddress: string | null;
	metadata: unknown;
	userAgent: string | null;
};

export type AuditFilters = PaginationFilters & {
	action?: string;
	actorUserId?: string;
	entityId?: string;
	entityType?: string;
};

export type CurrentAdminProfile = {
	createdAt: string;
	email: string;
	name: string;
	role: UserRole;
	status: ProfileStatus;
	updatedAt: string;
	userId: string;
	walletBalance: number | null;
};

export type AdminUser = {
	createdAt: string;
	email: string;
	emailVerified: boolean;
	name: string;
	role: UserRole | null;
	status: ProfileStatus | null;
	updatedAt: string;
	userId: string;
	walletBalance: number | null;
};

export type DailyReport = {
	accounting: {
		betDebits: number;
		betRefunds: number;
		ledgerCredits: number;
		ledgerDebits: number;
		manualCredits: number;
		manualDebits: number;
		netLedgerMovement: number;
		settlementCredits: number;
		walletLiability: number;
	};
	bets: {
		cancelled: number;
		lost: number;
		pending: number;
		total: number;
		totalPayout: number;
		totalStake: number;
		uniqueUsers: number;
		won: number;
	};
	draws: {
		closed: number;
		open: number;
		resulted: number;
		settledToday: number;
	};
	money: {
		approvedDeposits: number;
		approvedWithdrawals: number;
		depositAmount: number;
		netCash: number;
		withdrawalAmount: number;
	};
	operations: {
		grossGamingResult: number;
		newUsers: number;
		pendingDeposits: number;
		pendingMaxPayout: number;
		pendingWithdrawalAmount: number;
		pendingWithdrawals: number;
		safeBuffer: number;
	};
	range: {
		endAt: string;
		startAt: string;
	};
	treasury: { actualCash: number; latestReconciliationDiscrepancy: number | null; latestReconciledAt: string | null };
};

export type DailyReportFilters = {
	endAt: string;
	startAt: string;
};

export type FinanceTrendPoint = {
	date: string;
	deposits: number;
	withdrawals: number;
	netCashFlow: number;
};

export type DailyReportSignoff = {
	endAt: string;
	note: string | null;
	reportDate: string;
	signedAt: string;
	signedByUserId: string | null;
	snapshot: DailyReport;
	startAt: string;
};

export type DailyReportSignoffInput = DailyReportFilters & {
	note?: string;
	reportDate: string;
};

export type CreateUserInput = {
	email: string;
	emailVerified?: boolean;
	name: string;
	password: string;
};

export type UserFilters = PaginationFilters & {
	role?: UserRole;
	search?: string;
	status?: ProfileStatus;
};

export type ProfileUpsertInput = {
	role: UserRole;
	status: ProfileStatus;
	userId: string;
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

export type BetLimitUpdateInput = {
	defaultOdds: number;
	maxBet: number;
	minBet: number;
	perNumberCap: number;
};

export type BetNumberLimitConfig = {
	createdAt: string | null;
	id: string | null;
	isBlocked: boolean;
	isActive: boolean;
	maxBet?: number | null;
	openPendingStake?: number;
	perNumberCap?: number | null;
	number: string;
	updatedAt: string | null;
};

export type BetNumberLimitUpdateInput = {
	isBlocked?: boolean;
	maxBet?: number | null;
	perNumberCap?: number | null;
};

export type BetNumberLimitBatchInput = BetNumberLimitUpdateInput & {
	numbers: string[];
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
	note: string | null;
	paymentAccountId: string | null;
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
	userEmail: string;
	userId: string;
	userName: string;
};

export type WalletRequestFilters = PaginationFilters & {
	paymentReference?: string;
	status?: WalletRequestStatus;
	type?: WalletRequestType;
	userId?: string;
};

export type WalletRequestReviewInput = {
	decision: "approve" | "reject";
	requestId: string;
	reviewNote?: string;
};

export type WalletRequestReviewResult = {
	ledgerEntry?: LedgerEntry;
	request: WalletRequest;
	wallet?: {
		balance: number;
		userId: string;
	};
};

export type PaymentAccountsUpdateInput = PaymentAccounts;

export type TreasuryAccount = { id: string; label: string; type: "cash" | "kpay" | "wavepay" | "bank"; balance: number; isActive: boolean; paymentAccountId: string | null; createdAt: string; updatedAt: string };
export type TreasuryEntry = { id: string; accountId: string; type: "player_deposit" | "player_withdrawal" | "owner_capital" | "expense" | "adjustment"; amount: number; balanceAfter: number; referenceType: string; referenceId: string; note: string | null; createdAt: string; createdByUserId: string | null };
export type TreasuryEntryInput = { accountId: string; amount: number; note?: string; type: "owner_capital" | "expense" | "adjustment" };
export type TreasuryReconciliationInput = { accountId: string; statementBalance: number; note?: string };
export type TreasuryReconciliation = { id: string; accountId: string; statementBalance: number; systemBalance: number; discrepancy: number; note: string | null; recordedAt: string; recordedByUserId: string | null };

export type SupportChatThreadStatus = "closed" | "open";

export type SupportChatThreadSummary = {
	createdAt: string;
	id: string;
	lastMessageAt: string;
	lastMessageBody: string | null;
	playerEmail: string;
	playerName: string;
	playerUserId: string;
	status: SupportChatThreadStatus;
	subject: string;
	updatedAt: string;
};

export type SupportChatThread = Omit<
	SupportChatThreadSummary,
	"lastMessageBody"
>;

export type SupportChatMessage = {
	body: string;
	createdAt: string;
	id: string;
	senderKind: "admin" | "player";
	senderName: string | null;
	senderUserId: string | null;
	threadId: string;
};

export type SupportChatDetail = {
	messages: SupportChatMessage[];
	thread: SupportChatThread;
};

export type SupportChatFilters = PaginationFilters & {
	status?: SupportChatThreadStatus;
	userId?: string;
};

export type SendSupportMessageInput = {
	body: string;
	threadId: string;
};

export type SendSupportMessageResult = {
	message: SupportChatMessage;
	thread: SupportChatThread;
};
