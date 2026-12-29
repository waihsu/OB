export const queryKeys = {
	audit: (filters?: unknown) =>
		filters ? (["audit", filters] as const) : (["audit"] as const),
	bets: (filters?: unknown) =>
		filters ? (["bets", filters] as const) : (["bets"] as const),
	betLimits: (gameType?: "two_d" | "three_d") =>
		gameType ? (["bet-limits", gameType] as const) : (["bet-limits"] as const),
	betNumberLimits: () => ["bet-number-limits"] as const,
	chat: (filters?: unknown) =>
		filters ? (["support-chat", filters] as const) : (["support-chat"] as const),
	dashboard: () => ["dashboard"] as const,
	draws: (filters?: unknown) =>
		filters ? (["draws", filters] as const) : (["draws"] as const),
	ledger: (filters?: unknown) =>
		filters ? (["ledger", filters] as const) : (["ledger"] as const),
	me: () => ["me"] as const,
	paymentAccounts: () => ["payment-accounts"] as const,
	profiles: () => ["profiles"] as const,
	reports: (filters?: unknown) =>
		filters ? (["reports", filters] as const) : (["reports"] as const),
	thaiStockLive: () => ["thai-stock-live"] as const,
	user: (userId: string) => ["user", userId] as const,
	users: (filters?: unknown) =>
		filters ? (["users", filters] as const) : (["users"] as const),
	walletRequests: (filters?: unknown) =>
		filters
			? (["wallet-requests", filters] as const)
			: (["wallet-requests"] as const),
	walletTransactionLimits: () => ["wallet-transaction-limits"] as const,
	wallets: () => ["wallets"] as const,
};
