import { authClient } from "./auth-client";
import { apiOrigin } from "./runtime";

export type PlayerRealtimeResource =
	| "betLimit"
	| "bets"
	| "chat"
	| "draws"
	| "ledger"
	| "me"
	| "paymentAccounts"
	| "walletRequests";

export type PlayerRealtimeEvent = {
	at: string;
	id: string;
	resources: PlayerRealtimeResource[];
};

type RealtimeMessage = {
	data?: unknown;
	type?: string;
};

type Listener = (event: PlayerRealtimeEvent) => void;

const listeners = new Set<Listener>();
let socket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempts = 0;
let shouldConnect = false;

const websocketUrl = `${apiOrigin.replace(/^http/, "ws")}/player/ws`;
const NativeWebSocket = WebSocket as unknown as new (
	uri: string,
	protocols?: string | string[] | null,
	options?: { headers: Record<string, string> } | null,
) => WebSocket;

const clearReconnectTimer = () => {
	if (!reconnectTimer) return;
	clearTimeout(reconnectTimer);
	reconnectTimer = null;
};

const emit = (event: PlayerRealtimeEvent) => {
	for (const listener of listeners) listener(event);
};

const toPlayerEvent = (value: unknown): PlayerRealtimeEvent | null => {
	if (!value || typeof value !== "object") return null;
	const event = value as Partial<PlayerRealtimeEvent>;
	if (typeof event.id !== "string" || typeof event.at !== "string" || !Array.isArray(event.resources)) return null;
	return {
		at: event.at,
		id: event.id,
		resources: event.resources.filter((resource): resource is PlayerRealtimeResource => typeof resource === "string") as PlayerRealtimeResource[],
	};
};

const scheduleReconnect = () => {
	if (!shouldConnect || reconnectTimer) return;
	const delay = Math.min(1_000 * 2 ** reconnectAttempts, 30_000);
	reconnectAttempts += 1;
	reconnectTimer = setTimeout(() => {
		reconnectTimer = null;
		connect();
	}, delay);
};

const connect = () => {
	if (!shouldConnect || socket?.readyState === WebSocket.OPEN || socket?.readyState === WebSocket.CONNECTING) return;
	const cookie = authClient.getCookie();
	if (!cookie) return;

	const nextSocket = new NativeWebSocket(websocketUrl, null, { headers: { Cookie: cookie } });
	socket = nextSocket;

	nextSocket.onopen = () => {
		if (socket === nextSocket) reconnectAttempts = 0;
	};

	nextSocket.onmessage = (message) => {
		try {
			const payload = JSON.parse(String(message.data)) as RealtimeMessage;
			if (payload.type !== "player-event") return;
			const event = toPlayerEvent(payload.data);
			if (event) emit(event);
		} catch {
			// Ignore malformed realtime frames; the next server event can still refresh the screen.
		}
	};

	nextSocket.onerror = () => {
		// onclose schedules reconnects consistently across Android WebSocket implementations.
	};

	nextSocket.onclose = () => {
		if (socket === nextSocket) socket = null;
		scheduleReconnect();
	};
};

export const startPlayerRealtime = () => {
	shouldConnect = true;
	connect();

	return () => {
		shouldConnect = false;
		clearReconnectTimer();
		const currentSocket = socket;
		socket = null;
		if (currentSocket && currentSocket.readyState < WebSocket.CLOSING) currentSocket.close();
	};
};

export const subscribePlayerRealtime = (listener: Listener) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};
