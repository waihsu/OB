import { createId } from "../../lib/ids";
import { publishRealtimeEvent } from "../realtime/runtime";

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

type PlayerEventListener = (event: PlayerEvent) => void;

const listeners = new Map<
	string,
	{
		listener: PlayerEventListener;
		userId: string;
	}
>();

export const publishPlayerResources = (
	resources: PlayerResource[],
	options?: {
		userId?: string;
	},
) => {
	const event: PlayerEvent = {
		at: new Date().toISOString(),
		id: createId(),
		resources,
	};

	for (const subscription of listeners.values()) {
		if (!options?.userId || subscription.userId === options.userId) {
			subscription.listener(event);
		}
	}

	publishRealtimeEvent({
		audience: "player",
		event,
		eventName: "player-event",
		userId: options?.userId,
	});
};

export const subscribePlayerEvents = (
	userId: string,
	listener: PlayerEventListener,
) => {
	const id = createId();
	listeners.set(id, { listener, userId });

	return () => {
		listeners.delete(id);
	};
};
