import { api } from "@/shared/api/http";
import type {
	Bet,
	BetBatchWriteResult,
	BetFilters,
	BetLimitConfig,
	BetWriteResult,
	CancelBetResult,
	ChangePlayerPasswordInput,
	ChangePlayerPasswordResult,
	CreateWalletRequestInput,
	Draw,
	DrawGameType,
	DrawFilters,
	LedgerEntry,
	LedgerFilters,
	PaymentAccounts,
	PlaceBetInput,
	PlaceBetsInput,
	PlayerHomeDashboard,
	PlayerProfile,
	PlayerSecuritySummary,
	PlayerSession,
	RevokeOtherSessionsResult,
	PlayerSupportChat,
	SendSupportMessageInput,
	SendSupportMessageResult,
	ThaiStockLive,
	UpdatePlayerProfileInput,
	WalletRequest,
	WalletRequestFilters,
	WalletTransactionLimits,
	BetNumberLimitConfig,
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
	cancelBet: (betId: string) =>
		api<CancelBetResult>(`/player/bets/${betId}/cancel`, { method: "POST" }),
	getBetLimit: (gameType: DrawGameType) =>
		api<BetLimitConfig>(`/player/bet-limits/active/${gameType}`),
	getNumberLimit: (number: string, drawId?: string) =>
		api<BetNumberLimitConfig>(
			`/player/bet-limits/numbers/${number}${toQueryString({ drawId })}`,
		),
	getNumberLimits: (input: { drawId?: string; numbers: string[] }) =>
		api<BetNumberLimitConfig[]>("/player/bet-limits/numbers/batch", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	getMe: () => api<PlayerProfile>("/player/me"),
	getSecuritySummary: () =>
		api<PlayerSecuritySummary>("/player/me/security"),
	listSessions: () => api<PlayerSession[]>("/player/me/sessions"),
	revokeOtherSessions: () =>
		api<RevokeOtherSessionsResult>("/player/me/sessions/revoke-others", {
			method: "POST",
		}),
	updateProfile: (input: UpdatePlayerProfileInput) =>
		api<PlayerProfile>("/player/me", {
			body: JSON.stringify(input),
			method: "PATCH",
		}),
	changePassword: (input: ChangePlayerPasswordInput) =>
		api<ChangePlayerPasswordResult>("/player/me/password", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	getPaymentAccounts: () => api<PaymentAccounts>("/player/payment-accounts"),
	getWalletTransactionLimits: () => api<WalletTransactionLimits>("/player/wallet-limits"),
	getHomeDashboard: () => api<PlayerHomeDashboard>("/player/dashboard"),
	getThaiStockLive: () => api<ThaiStockLive>("/player/thai-stock/live"),
	listBets: (filters: BetFilters = {}) =>
		api<Bet[]>(`/player/bets${toQueryString(filters)}`),
	listDraws: (filters: DrawFilters = {}) =>
		api<Draw[]>(`/player/draws${toQueryString(filters)}`),
	listLedger: (filters: LedgerFilters = {}) =>
		api<LedgerEntry[]>(`/player/ledger${toQueryString(filters)}`),
	listWalletRequests: (filters: WalletRequestFilters = {}) =>
		api<WalletRequest[]>(`/player/wallet-requests${toQueryString(filters)}`),
	placeBet: (input: PlaceBetInput) =>
		api<BetWriteResult>("/player/bets", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	placeBets: (input: PlaceBetsInput) =>
		api<BetBatchWriteResult>("/player/bets/batch", {
			body: JSON.stringify(input),
			method: "POST",
		}),
	createWalletRequest: (input: CreateWalletRequestInput) =>
		api<WalletRequest>("/player/wallet-requests", {
			body: JSON.stringify({
				amount: input.amount,
				idempotencyKey: input.idempotencyKey,
				note: input.note || undefined,
				paymentAccountId: input.paymentAccountId || undefined,
				paymentAccountName: input.paymentAccountName || undefined,
				paymentMethod: input.paymentMethod,
				paymentPhone: input.paymentPhone || undefined,
				paymentProofKey: input.paymentProofKey || undefined,
				paymentReference: input.paymentReference || undefined,
				senderAccountName: input.senderAccountName || undefined,
				senderPhone: input.senderPhone || undefined,
				type: input.type,
			}),
			method: "POST",
		}),
	cancelWalletRequest: (requestId: string) =>
		api<WalletRequest>(`/player/wallet-requests/${requestId}/cancel`, {
			method: "POST",
		}),
	getSupportChat: () => api<PlayerSupportChat>("/player/support-chat"),
	sendSupportMessage: (input: SendSupportMessageInput) =>
		api<SendSupportMessageResult>("/player/support-chat/messages", {
			body: JSON.stringify(input),
			method: "POST",
		}),
};
