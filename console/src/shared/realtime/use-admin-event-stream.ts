import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "@/shared/api/config";
import { queryKeys } from "@/shared/api/query-keys";
import type { AdminEvent, AdminResource } from "./types";

type RealtimeStatus = "connecting" | "connected" | "disconnected";

let currentStatus: RealtimeStatus = "connecting";
const statusListeners = new Set<() => void>();

const setStatus = (status: RealtimeStatus) => {
	currentStatus = status;
	for (const listener of statusListeners) {
		listener();
	}
};

const subscribeStatus = (listener: () => void) => {
	statusListeners.add(listener);
	return () => statusListeners.delete(listener);
};

const getStatus = () => currentStatus;

const shouldUseSseFallback = () => {
	const url = new URL(API_BASE_URL);

	return (
		url.protocol === "http:" &&
		(url.hostname === "localhost" || url.hostname === "127.0.0.1") &&
		(url.port === "3000" || url.port === "")
	);
};

const keyForResource = (resource: AdminResource) => {
	switch (resource) {
		case "audit":
			return queryKeys.audit();
		case "bets":
			return queryKeys.bets();
		case "betLimits":
			return queryKeys.betLimits();
		case "chat":
			return queryKeys.chat();
		case "draws":
			return queryKeys.draws();
		case "ledger":
			return queryKeys.ledger();
		case "paymentAccounts":
			return queryKeys.paymentAccounts();
		case "profiles":
			return queryKeys.profiles();
		case "walletRequests":
			return queryKeys.walletRequests();
		case "wallets":
			return queryKeys.wallets();
	}
};

export const useAdminEventStream = (enabled = true) => {
	const queryClient = useQueryClient();

	useEffect(() => {
		if (!enabled) {
			setStatus("disconnected");
			return;
		}

		setStatus("connecting");
		const useSseFallback = shouldUseSseFallback();
		const websocketUrl = new URL("/admin/ws", API_BASE_URL);
		websocketUrl.protocol = websocketUrl.protocol === "https:" ? "wss:" : "ws:";
		const eventSourceUrl = new URL("/admin/events", API_BASE_URL);
		let socket: WebSocket | undefined;
		let eventSource: EventSource | undefined;
		let reconnectTimer: number | undefined;
		let pingTimer: number | undefined;
		let closedByCleanup = false;

		const connect = () => {
			socket = new WebSocket(websocketUrl);

			socket.addEventListener("open", () => {
				setStatus("connected");
				pingTimer = window.setInterval(() => {
					if (socket?.readyState === WebSocket.OPEN) {
						socket.send("ping");
					}
				}, 25_000);
			});

			socket.addEventListener("close", () => {
				if (pingTimer) {
					window.clearInterval(pingTimer);
					pingTimer = undefined;
				}

				if (closedByCleanup) {
					return;
				}

				setStatus("disconnected");
				reconnectTimer = window.setTimeout(() => {
					setStatus("connecting");
					connect();
				}, 2_000);
			});

			socket.addEventListener("error", () => setStatus("disconnected"));

			socket.addEventListener("message", (message) => {
				let envelope: { data?: unknown; type?: string };

				try {
					envelope = JSON.parse(String(message.data)) as {
						data?: unknown;
						type?: string;
					};
				} catch (error) {
					console.warn("Ignored malformed admin websocket message", error);
					return;
				}

				if (envelope.type === "connected" || envelope.type === "pong") {
					setStatus("connected");
					return;
				}

				if (envelope.type !== "admin-event") {
					return;
				}

				const event = envelope.data as AdminEvent;
				scheduleInvalidate(event.resources);
			});
		};

		const handleOnline = () => {
			if (useSseFallback) {
				return;
			}

			if (!socket || socket.readyState === WebSocket.CLOSED) {
				setStatus("connecting");
				connect();
			}
		};
		const handleOffline = () => setStatus("disconnected");
		const pendingResources = new Set<AdminResource>();
		let flushTimer: number | undefined;

		const scheduleInvalidate = (resources: AdminResource[]) => {
			for (const resource of resources) {
				pendingResources.add(resource);
			}

			if (flushTimer) {
				return;
			}

			flushTimer = window.setTimeout(() => {
				const resourcesToInvalidate = [...pendingResources];
				pendingResources.clear();
				flushTimer = undefined;

				for (const resource of resourcesToInvalidate) {
					void queryClient.invalidateQueries({
						queryKey: keyForResource(resource),
						refetchType: "active",
					});
				}

				void queryClient.invalidateQueries({
					queryKey: queryKeys.dashboard(),
					refetchType: "active",
				});
			}, 500);
		};

		if (useSseFallback) {
			eventSource = new EventSource(eventSourceUrl, { withCredentials: true });
			eventSource.addEventListener("connected", () => setStatus("connected"));
			eventSource.addEventListener("heartbeat", () => setStatus("connected"));
			eventSource.addEventListener("error", () => setStatus("disconnected"));
			eventSource.addEventListener("admin-event", (message) => {
				try {
					const event = JSON.parse(String(message.data)) as AdminEvent;
					scheduleInvalidate(event.resources);
				} catch (error) {
					console.warn("Ignored malformed admin SSE message", error);
				}
			});
		} else {
			connect();
		}
		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);

		return () => {
			closedByCleanup = true;
			if (flushTimer) {
				window.clearTimeout(flushTimer);
			}
			if (reconnectTimer) {
				window.clearTimeout(reconnectTimer);
			}
			if (pingTimer) {
				window.clearInterval(pingTimer);
			}
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
			eventSource?.close();
			socket?.close();
			setStatus("disconnected");
		};
	}, [enabled, queryClient]);
};

export const useRealtimeStatus = () => {
	const status = useSyncExternalStore(subscribeStatus, getStatus, getStatus);

	return {
		label:
			status === "connected"
				? "Realtime connected"
				: status === "connecting"
					? "Realtime connecting"
					: "Realtime offline",
		status,
	};
};
