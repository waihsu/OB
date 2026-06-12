export type AdminResource =
	| "audit"
	| "bets"
	| "betLimits"
	| "chat"
	| "draws"
	| "ledger"
	| "paymentAccounts"
	| "profiles"
	| "walletRequests"
	| "wallets";

export type AdminEvent = {
	action: string;
	at: string;
	entityId: string;
	entityType: string;
	id: string;
	resources: AdminResource[];
};
