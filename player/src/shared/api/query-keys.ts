export const queryKeys = {
	betLimit: (gameType?: "two_d" | "three_d") =>
		gameType ? (["bet-limit", gameType] as const) : (["bet-limit"] as const),
	bets: (filters?: unknown) =>
		filters ? (["bets", filters] as const) : (["bets"] as const),
	chat: () => ["support-chat"] as const,
	dashboard: () => ["dashboard"] as const,
	draws: (filters?: unknown) =>
		filters ? (["draws", filters] as const) : (["draws"] as const),
	ledger: (filters?: unknown) =>
		filters ? (["ledger", filters] as const) : (["ledger"] as const),
	me: () => ["me"] as const,
	numberLimit: (number: string, drawId?: string) =>
		["number-limit", number, drawId] as const,
	numberLimits: (numbers: string[], drawId?: string) =>
		["number-limits", drawId, numbers] as const,
	paymentAccounts: () => ["payment-accounts"] as const,
	walletTransactionLimits: () => ["wallet-transaction-limits"] as const,
	security: () => ["security"] as const,
	sessions: () => ["sessions"] as const,
	thaiStockLive: () => ["thai-stock-live"] as const,
	walletRequests: (filters?: unknown) =>
		filters
			? (["wallet-requests", filters] as const)
			: (["wallet-requests"] as const),
};
