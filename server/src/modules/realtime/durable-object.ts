import { logError } from "../../lib/logger";

type ClientKind = "admin" | "player";

declare const WebSocketPair: {
	new (): {
		0: WebSocket;
		1: WebSocket;
	};
};

type WebSocketResponseInit = ResponseInit & {
	webSocket: WebSocket;
};

type WorkerWebSocket = WebSocket & {
	accept: () => void;
};

type ClientMeta = {
	kind: ClientKind;
	role?: string;
	userId: string;
};

type PublishPayload = {
	audience: ClientKind;
	event: unknown;
	eventName: string;
	userId?: string;
};

export class RealtimeHub {
	private sockets = new Map<WebSocket, ClientMeta>();

	async fetch(request: Request) {
		try {
			const url = new URL(request.url);

			if (url.pathname === "/connect") {
				return this.connect(request);
			}

			if (url.pathname === "/publish" && request.method === "POST") {
				const payload = (await request.json()) as PublishPayload;
				this.publish(payload);
				return new Response(null, { status: 204 });
			}

			return new Response("Not found", { status: 404 });
		} catch (err) {
			logError("realtime.fetch_failed", err);
			return new Response("Realtime hub error", { status: 500 });
		}
	}


	private connect(request: Request) {
		try {
			if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
				return new Response("Expected WebSocket", { status: 426 });
			}

			const kind = request.headers.get("x-ob-client-kind") as ClientKind | null;
			const userId = request.headers.get("x-ob-user-id");

			if ((kind !== "admin" && kind !== "player") || !userId) {
				return new Response("Unauthorized", { status: 401 });
			}

			const pair = new WebSocketPair();
			const client = pair[0];
			const server = pair[1] as WorkerWebSocket;

			try {
				server.accept();
			} catch (err) {
				logError("realtime.websocket_accept_failed", err);
				return new Response("WebSocket accept failed", { status: 500 });
			}

			this.sockets.set(server, {
				kind,
				role: request.headers.get("x-ob-role") ?? undefined,
				userId,
			});

			server.addEventListener("close", () => this.sockets.delete(server));
			server.addEventListener("error", () => {
				this.sockets.delete(server);
			});
			server.addEventListener("message", (event: MessageEvent) => {
				try {
					if (event.data === "ping") {
						server.send(JSON.stringify({ at: new Date().toISOString(), type: "pong" }));
					}
				} catch (err) {
					logError("realtime.message_handler_failed", err);
				}
			});

			try {
				server.send(
					JSON.stringify({
						at: new Date().toISOString(),
						type: "connected",
					}),
				);
			} catch (err) {
				logError("realtime.connection_confirmation_failed", err);
			}

			return new Response(null, {
				status: 101,
				webSocket: client,
			} as WebSocketResponseInit);
		} catch (err) {
			logError("realtime.connect_failed", err);
			return new Response("Realtime hub connect error", { status: 500 });
		}
	}

	private publish(payload: PublishPayload) {
		const message = JSON.stringify({
			data: payload.event,
			type: payload.eventName,
		});

		for (const [socket, meta] of this.sockets) {
			if (meta.kind !== payload.audience) {
				continue;
			}

			if (payload.audience === "player" && payload.userId && meta.userId !== payload.userId) {
				continue;
			}

			try {
				socket.send(message);
			} catch {
				this.sockets.delete(socket);
			}
		}
	}
}
