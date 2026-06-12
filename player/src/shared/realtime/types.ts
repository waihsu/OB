export type PlayerResource =
	| "betLimit"
	| "bets"
	| "chat"
	| "draws"
	| "ledger"
	| "me"
	| "paymentAccounts"
	| "walletRequests";

export type PlayerEvent = {
	at: string;
	id: string;
	resources: PlayerResource[];
};
