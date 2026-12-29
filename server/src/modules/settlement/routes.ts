import type { Hono } from "hono";
import { ok } from "../../http/response";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { previewDrawSettlement, settleDraw } from "./service";

export const registerSettlementRoutes = (app: Hono) => {
	app.get(
		"/admin/draws/:id/settlement-preview",
		requirePermission("settlement.write"),
		async (c) => {
			return ok(c, await previewDrawSettlement(c.req.param("id")));
		},
	);
	app.post("/admin/draws/:id/settle", requirePermission("settlement.write"), async (c) => {
		const actor = getActor(c);
		const result = await settleDraw(c.req.param("id"), {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, result);
	});
};
