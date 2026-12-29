import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { paginationQuerySchema, parseJson, parseQuery } from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { requirePlayerSession } from "../player/middleware";
import { getPlayerActor } from "../player/utils";
import {
	closeSupportThread,
	getPlayerSupportChat,
	getSupportThread,
	listSupportThreads,
	reopenSupportThread,
	sendAdminSupportMessage,
	sendPlayerSupportMessage,
} from "./service";

const messageSchema = z.object({
	body: z.string().min(1).max(2000),
});

const threadQuerySchema = paginationQuerySchema.extend({
	status: z.enum(["closed", "open"]).optional(),
	userId: z.string().optional(),
});

export const registerSupportChatRoutes = (app: Hono) => {
	app.get("/player/support-chat", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const query = parseQuery(c, paginationQuerySchema);

		return ok(c, await getPlayerSupportChat(actor.userId, query));
	});

	app.post("/player/support-chat/messages", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, messageSchema);
		const result = await sendPlayerSupportMessage(
			{
				body: body.body,
				playerUserId: actor.userId,
			},
			{
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			},
		);

		return ok(c, result, 201);
	});

	app.get("/admin/support-chat/threads", requirePermission("support.read"), async (c) => {
		const query = parseQuery(c, threadQuerySchema);
		return ok(c, await listSupportThreads(query));
	});

	app.get("/admin/support-chat/threads/:id", requirePermission("support.read"), async (c) => {
		return ok(c, await getSupportThread(c.req.param("id")));
	});

	app.post(
		"/admin/support-chat/threads/:id/messages",
		requirePermission("support.write"),
		async (c) => {
			const actor = getActor(c);
			const body = await parseJson(c, messageSchema);
			const result = await sendAdminSupportMessage(
				c.req.param("id"),
				{ body: body.body },
				{
					actorUserId: actor.userId,
					ipAddress: c.req.header("x-forwarded-for"),
					userAgent: c.req.header("user-agent"),
				},
			);

			return ok(c, result, 201);
		},
	);

	app.post("/admin/support-chat/threads/:id/close", requirePermission("support.write"), async (c) => {
		const actor = getActor(c);
		const result = await closeSupportThread(c.req.param("id"), {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, result);
	});

	app.post(
		"/admin/support-chat/threads/:id/reopen",
		requirePermission("support.write"),
		async (c) => {
			const actor = getActor(c);
			const result = await reopenSupportThread(c.req.param("id"), {
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			});

			return ok(c, result);
		},
	);
};
