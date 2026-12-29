import { createApp } from "./app";
import { env } from "./config/env";
import { registerShutdownHooks } from "./lifecycle/shutdown";
import { getSessionFromHeaders, playerAuthScope } from "./modules/auth/session";
import { subscribePlayerEvents } from "./modules/player/events";
export type { WalletProofFileRouter } from "./modules/upload/uploadthing";

const app = createApp();

registerShutdownHooks();

type PlayerSocketData = {
	userId: string;
};

const socketSubscriptions = new WeakMap<Bun.ServerWebSocket<PlayerSocketData>, () => void>();

const server = Bun.serve<PlayerSocketData>({
	async fetch(request, server) {
		const url = new URL(request.url);

		if (url.pathname === "/player/ws" && request.headers.get("Upgrade")?.toLowerCase() === "websocket") {
			const session = await getSessionFromHeaders(request.headers, playerAuthScope);
			if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

			return server.upgrade(request, { data: { userId: session.user.id } })
				? undefined
				: new Response("Unable to upgrade realtime connection", { status: 500 });
		}

		return app.fetch(request);
	},
	port: env.PORT,
	websocket: {
		close(socket) {
			socketSubscriptions.get(socket)?.();
			socketSubscriptions.delete(socket);
		},
		message(socket, message) {
			if (String(message) === "ping") socket.send(JSON.stringify({ at: new Date().toISOString(), type: "pong" }));
		},
		open(socket) {
			const unsubscribe = subscribePlayerEvents(socket.data.userId, (event) => {
				try {
					socket.send(JSON.stringify({ data: event, type: "player-event" }));
				} catch {
					unsubscribe();
				}
			});
			socketSubscriptions.set(socket, unsubscribe);
			socket.send(JSON.stringify({ at: new Date().toISOString(), type: "connected" }));
		},
	},
});

console.info(`Started server: http://localhost:${server.port}`);
