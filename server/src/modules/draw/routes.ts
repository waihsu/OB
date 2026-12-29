import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import {
	drawNumberSchema,
	paginationQuerySchema,
	parseJson,
	parseQuery,
} from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { fetchThaiStockLive, syncThaiStockDraws } from "../thai-stock/service";
import { listDraws } from "./queries";
import { closeDraw, confirmDrawResult, createDraw, setDrawResult } from "./service";

const drawCreateSchema = z.object({
	closeAt: z.coerce.date(),
	gameType: z.enum(["two_d", "three_d"]).optional(),
	name: z.string().min(1).max(120),
	openAt: z.coerce.date(),
	status: z.enum(["draft", "open"]).optional(),
});

const drawResultSchema = z.object({
	result: drawNumberSchema,
});

const drawQuerySchema = paginationQuerySchema.extend({
	status: z
		.enum([
			"draft",
			"open",
			"closed",
			"result_pending_review",
			"resulted",
			"settled",
			"cancelled",
		])
		.optional(),
});

export const registerDrawRoutes = (app: Hono) => {
	app.post("/admin/draws", requirePermission("draw.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, drawCreateSchema);
		const draw = await createDraw(body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, draw, 201);
	});

	app.get("/admin/draws", requirePermission("draw.read"), async (c) => {
		const query = parseQuery(c, drawQuerySchema);
		return ok(c, await listDraws(query));
	});

	app.get("/admin/thai-stock/live", requirePermission("draw.read"), async (c) => {
		return ok(c, await fetchThaiStockLive());
	});

	app.post("/admin/draws/sync-thai-stock", requirePermission("draw.write"), async (c) => {
		const actor = getActor(c);
		const result = await syncThaiStockDraws({
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, result);
	});

	app.post("/admin/draws/:id/close", requirePermission("draw.write"), async (c) => {
		const actor = getActor(c);
		const draw = await closeDraw(c.req.param("id"), {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, draw);
	});

	app.post("/admin/draws/:id/result", requirePermission("draw.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, drawResultSchema);
		const draw = await setDrawResult(c.req.param("id"), body.result, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, draw);
	});

	app.post(
		"/admin/draws/:id/confirm-result",
		requirePermission("settlement.write"),
		async (c) => {
			const actor = getActor(c);
			return ok(
				c,
				await confirmDrawResult(c.req.param("id"), {
					actorUserId: actor.userId,
					ipAddress: c.req.header("x-forwarded-for"),
					userAgent: c.req.header("user-agent"),
				}),
			);
		},
	);
};
