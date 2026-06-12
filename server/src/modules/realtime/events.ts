import { createId } from "../../lib/ids";
import { publishRealtimeEvent } from "./runtime";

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

type AdminEventListener = (event: AdminEvent) => void;

const listeners = new Map<string, AdminEventListener>();

const resourcesForAuditAction = (
	action: string,
	entityType: string,
): AdminResource[] => {
	const resources = new Set<AdminResource>(["audit"]);

	if (entityType === "draw" || action.startsWith("draw.")) {
		resources.add("draws");
	}

	if (entityType === "bet_limit" || action.startsWith("bet.limit.")) {
		resources.add("betLimits");
	}

	if (entityType === "bet" || (action.startsWith("bet.") && !action.startsWith("bet.limit."))) {
		resources.add("bets");
		resources.add("ledger");
		resources.add("wallets");
	}

	if (entityType === "wallet" || action.startsWith("wallet.")) {
		resources.add("ledger");
		resources.add("wallets");
	}

	if (entityType === "wallet_request" || action.startsWith("wallet_request.")) {
		resources.add("walletRequests");
	}

	if (entityType === "profile" || action.startsWith("profile.")) {
		resources.add("profiles");
	}

	if (entityType === "settings" && action === "payment_accounts.update") {
		resources.add("paymentAccounts");
	}

	if (entityType === "support_chat_thread" || action.startsWith("support_chat.")) {
		resources.add("chat");
	}

	if (action === "draw.settle") {
		resources.add("bets");
		resources.add("ledger");
		resources.add("wallets");
	}

	if (action === "wallet_request.approve") {
		resources.add("ledger");
		resources.add("wallets");
	}

	return [...resources];
};

export const createAdminEventFromAudit = (input: {
	action: string;
	entityId: string;
	entityType: string;
}): AdminEvent => ({
	action: input.action,
	at: new Date().toISOString(),
	entityId: input.entityId,
	entityType: input.entityType,
	id: createId(),
	resources: resourcesForAuditAction(input.action, input.entityType),
});

export const publishAdminEvent = (event: AdminEvent) => {
	for (const listener of listeners.values()) {
		listener(event);
	}

	publishRealtimeEvent({
		audience: "admin",
		event,
		eventName: "admin-event",
	});
};

export const subscribeAdminEvents = (listener: AdminEventListener) => {
	const id = createId();
	listeners.set(id, listener);

	return () => {
		listeners.delete(id);
	};
};
