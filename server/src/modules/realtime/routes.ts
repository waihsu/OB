import type { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { requirePermission } from "../admin/middleware";
import { subscribeAdminEvents } from "./events";

export const registerRealtimeRoutes = (app: Hono) => {
	app.get("/admin/events", requirePermission("realtime.read"), (c) => {
		return streamSSE(c, async (stream) => {
			const unsubscribe = subscribeAdminEvents((event) => {
				void stream
					.writeSSE({
						data: JSON.stringify(event),
						event: "admin-event",
						id: event.id,
					})
					.catch(() => {
						stream.abort();
					});
			});

			stream.onAbort(unsubscribe);

			await stream.writeSSE({
				data: JSON.stringify({ at: new Date().toISOString() }),
				event: "connected",
			});

			while (!stream.aborted) {
				await stream.sleep(25_000);

				if (!stream.aborted) {
					await stream.writeSSE({
						data: JSON.stringify({ at: new Date().toISOString() }),
						event: "heartbeat",
					});
				}
			}

			unsubscribe();
		});
	});
};
