import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import {
	parseJson,
	parseQuery,
	paginationQuerySchema,
	positiveIntSchema,
	twoDigitNumberSchema,
} from "../../lib/validation";
import { requireRole } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { cancelBet, listBets, placeBet } from "./service";

const placeBetSchema = z.object({
	amount: positiveIntSchema,
	drawId: z.string().min(1),
	idempotencyKey: z.string().min(8).max(120).optional(),
	number: twoDigitNumberSchema,
	odds: positiveIntSchema.optional(),
	userId: z.string().min(1),
});

const betQuerySchema = paginationQuerySchema.extend({
	drawId: z.string().optional(),
	number: twoDigitNumberSchema.optional(),
	status: z.enum(["pending", "cancelled", "won", "lost"]).optional(),
	userId: z.string().optional(),
});

export const registerBetRoutes = (app: Hono) => {
	app.post("/admin/bets", requireRole("operator"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, placeBetSchema);
		const result = await placeBet(body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, result, 201);
	});

	app.post("/admin/bets/:id/cancel", requireRole("operator"), async (c) => {
		const actor = getActor(c);
		const result = await cancelBet(c.req.param("id"), {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, result);
	});

	app.get("/admin/bets", requireRole("viewer"), async (c) => {
		const query = parseQuery(c, betQuerySchema);
		const rows = await listBets(query);

		return ok(c, rows);
	});
};
