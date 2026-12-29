import { api } from "@/shared/api/http";
import type {
	AuditLog,
	AuditFilters,
	Bet,
	BetFilters,
	BetLimitConfig,
	BetLimitUpdateInput,
	BetNumberLimitBatchInput,
	BetNumberLimitConfig,
	BetNumberLimitUpdateInput,
	BetWriteResult,
	CreateUserInput,
	CreateDrawInput,
	AdminUser,
	CurrentAdminProfile,
	DailyReport,
	DailyReportFilters,
	DailyReportSignoff,
	DailyReportSignoffInput,
	FinanceTrendPoint,
	Draw,
	DrawGameType,
	DrawFilters,
	LedgerEntry,
	LedgerFilters,
	PaymentAccounts,
	PaymentAccountsUpdateInput,
	PlaceBetInput,
	SetDrawResultInput,
	SettlementResult,
	SettlementPreview,
	ThaiStockLive,
	ThaiStockSyncResult,
	WalletAdjustmentInput,
	WalletAdjustmentResult,
	ProfileUpsertInput,
	SendSupportMessageInput,
	SendSupportMessageResult,
	SupportChatDetail,
	SupportChatFilters,
	SupportChatThread,
	SupportChatThreadSummary,
	UserFilters,
	WalletRequest,
	WalletRequestFilters,
	WalletRequestReviewInput,
	WalletRequestReviewResult,
	WalletTransactionLimits,
	TreasuryAccount,
	TreasuryEntry,
	TreasuryEntryInput,
	TreasuryReconciliationInput,
	TreasuryReconciliation,
} from "./types";

const toQueryString = (
	filters: Record<string, number | string | undefined>,
) => {
	const params = new URLSearchParams();

	for (const [key, value] of Object.entries(filters)) {
		if (value !== undefined && value !== "") {
			params.set(key, String(value));
		}
	}

	const query = params.toString();
	return query ? `?${query}` : "";
};

export const operationsApi = {
	adjustWallet: (input: WalletAdjustmentInput) =>
		api<WalletAdjustmentResult>(`/admin/wallets/${input.userId}/adjust`, {
			body: JSON.stringify({
				amount: input.amount,
				idempotencyKey: input.idempotencyKey,
				note: input.note || undefined,
				type: input.type,
			}),
			method: "POST",
		}),
	cancelBet: (betId: string) =>
		api<BetWriteResult>(`/admin/bets/${betId}/cancel`, { method: "POST" }),
	closeDraw: (drawId: string) =>
		api<Draw>(`/admin/draws/${drawId}/close`, { method: "POST" }),
	createDraw: (input: CreateDrawInput) =>
		api<Draw>("/admin/draws", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	createUser: (input: CreateUserInput) =>
		api<AdminUser>("/admin/users", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	getMe: () => api<CurrentAdminProfile>("/admin/me"),
	getDailyReport: (filters: DailyReportFilters) =>
		api<DailyReport>(`/admin/reports/daily${toQueryString(filters)}`),
	getFinanceTrend: (days: 7 | 30 | 90) =>
		api<FinanceTrendPoint[]>(`/admin/reports/finance-trend${toQueryString({ days })}`),
	getDailyReportSignoff: (reportDate: string) =>
		api<DailyReportSignoff | null>(
			`/admin/reports/daily/signoff${toQueryString({ reportDate })}`,
		),
	getUser: (userId: string) => api<AdminUser>(`/admin/users/${userId}`),
	verifyUserEmail: (userId: string) =>
		api<{ emailVerified: boolean; userId: string }>(
			`/admin/users/${userId}/verify-email`,
			{ method: "POST" },
		),
	getSupportThread: (threadId: string) =>
		api<SupportChatDetail>(`/admin/support-chat/threads/${threadId}`),
	getPaymentAccounts: () => api<PaymentAccounts>("/admin/payment-accounts"),
	getWalletTransactionLimits: () => api<WalletTransactionLimits>("/admin/wallet-limits"),
	getBetLimit: (gameType: DrawGameType) =>
		api<BetLimitConfig>(`/admin/bet-limits/active/${gameType}`),
	listNumberLimits: () =>
		api<BetNumberLimitConfig[]>("/admin/bet-limits/numbers"),
	getThaiStockLive: () => api<ThaiStockLive>("/admin/thai-stock/live"),
	listAudit: (filters: AuditFilters = {}) =>
		api<AuditLog[]>(`/admin/audit${toQueryString(filters)}`),
	listBets: (filters: BetFilters = {}) =>
		api<Bet[]>(`/admin/bets${toQueryString(filters)}`),
	listDraws: (filters: DrawFilters = {}) =>
		api<Draw[]>(`/admin/draws${toQueryString(filters)}`),
	listLedger: (filters: LedgerFilters = {}) =>
		api<LedgerEntry[]>(`/admin/ledger${toQueryString(filters)}`),
	listUsers: (filters: UserFilters = {}) =>
		api<AdminUser[]>(`/admin/users${toQueryString(filters)}`),
	listSupportThreads: (filters: SupportChatFilters = {}) =>
		api<SupportChatThreadSummary[]>(
			`/admin/support-chat/threads${toQueryString(filters)}`,
		),
	listWalletRequests: (filters: WalletRequestFilters = {}) =>
		api<WalletRequest[]>(
			`/admin/wallet-requests${toQueryString(filters)}`,
		),
	listTreasuryAccounts: () => api<TreasuryAccount[]>("/admin/treasury/accounts"),
	listTreasuryEntries: (filters: { accountId?: string; limit?: number; offset?: number } = {}) => api<TreasuryEntry[]>(`/admin/treasury/entries${toQueryString(filters)}`),
	listTreasuryReconciliations: (filters: { accountId?: string; limit?: number; offset?: number } = {}) => api<TreasuryReconciliation[]>(`/admin/treasury/reconciliations${toQueryString(filters)}`),
	postTreasuryEntry: (input: TreasuryEntryInput) => api<{ account: TreasuryAccount; entry: TreasuryEntry }>("/admin/treasury/entries", { body: JSON.stringify(input), method: "POST" }),
	reconcileTreasury: (input: TreasuryReconciliationInput) => api<TreasuryReconciliation>("/admin/treasury/reconciliations", { body: JSON.stringify(input), method: "POST" }),
	placeBet: (input: PlaceBetInput) =>
		api<BetWriteResult>("/admin/bets", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	closeSupportThread: (threadId: string) =>
		api<SupportChatThread>(`/admin/support-chat/threads/${threadId}/close`, {
			method: "POST",
		}),
	reopenSupportThread: (threadId: string) =>
		api<SupportChatThread>(`/admin/support-chat/threads/${threadId}/reopen`, {
			method: "POST",
		}),
	sendSupportMessage: (input: SendSupportMessageInput) =>
		api<SendSupportMessageResult>(
			`/admin/support-chat/threads/${input.threadId}/messages`,
			{
				body: JSON.stringify({ body: input.body }),
				method: "POST",
			},
		),
	reviewWalletRequest: (input: WalletRequestReviewInput) =>
		api<WalletRequestReviewResult>(
			`/admin/wallet-requests/${input.requestId}/review`,
			{
				body: JSON.stringify({
					decision: input.decision,
					reviewNote: input.reviewNote || undefined,
				}),
				method: "POST",
			},
		),
	setDrawResult: (input: SetDrawResultInput) =>
		api<Draw>(`/admin/draws/${input.drawId}/result`, {
			body: JSON.stringify({ result: input.result }),
			method: "POST",
		}),
	confirmDrawResult: (drawId: string) =>
		api<Draw>(`/admin/draws/${drawId}/confirm-result`, {
			method: "POST",
		}),
	settleDraw: (drawId: string) =>
		api<SettlementResult>(`/admin/draws/${drawId}/settle`, {
			method: "POST",
		}),
	previewDrawSettlement: (drawId: string) =>
		api<SettlementPreview>(`/admin/draws/${drawId}/settlement-preview`),
	syncThaiStockDraws: () =>
		api<ThaiStockSyncResult>("/admin/draws/sync-thai-stock", {
			method: "POST",
		}),
	signOffDailyReport: (input: DailyReportSignoffInput) =>
		api<DailyReportSignoff>("/admin/reports/daily/signoff", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	updateBetLimit: (gameType: DrawGameType, input: BetLimitUpdateInput) =>
		api<BetLimitConfig>(`/admin/bet-limits/active/${gameType}`, {
			body: JSON.stringify(input),
			method: "PUT",
		}),
	deleteNumberLimit: (number: string) =>
		api<BetNumberLimitConfig>(`/admin/bet-limits/numbers/${number}`, {
			method: "DELETE",
		}),
	getNumberLimit: (number: string) =>
		api<BetNumberLimitConfig>(`/admin/bet-limits/numbers/${number}`),
	updateNumberLimitsBatch: (input: BetNumberLimitBatchInput) =>
		Promise.all(
			input.numbers.map((number) =>
				operationsApi.updateNumberLimit(number, {
					isBlocked: input.isBlocked,
					maxBet: input.maxBet,
					perNumberCap: input.perNumberCap,
				}),
			),
		),
	updateNumberLimit: (number: string, input: BetNumberLimitUpdateInput) =>
		api<BetNumberLimitConfig>(`/admin/bet-limits/numbers/${number}`, {
			body: JSON.stringify(input),
			method: "PUT",
		}),
	updatePaymentAccounts: (input: PaymentAccountsUpdateInput) =>
		api<PaymentAccounts>("/admin/payment-accounts", {
			body: JSON.stringify(input),
			method: "PUT",
		}),
	updateWalletTransactionLimits: (input: WalletTransactionLimits) =>
		api<WalletTransactionLimits>("/admin/wallet-limits", {
			body: JSON.stringify(input),
			method: "PUT",
		}),
	upsertProfile: (input: ProfileUpsertInput) =>
		api<{ role: string; status: string; userId: string }>(
			`/admin/profiles/${input.userId}`,
			{
				body: JSON.stringify({
					role: input.role,
					status: input.status,
				}),
				method: "PUT",
			},
		),
};
