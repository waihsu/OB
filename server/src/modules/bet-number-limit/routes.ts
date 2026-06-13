import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { parseJson, twoDigitNumberSchema } from "../../lib/validation";
import { requireRole } from "../admin/middleware";
import { getActor } from "../admin/utils";
import {
	disableActiveNumberLimit,
	getActiveNumberLimit,
	listActiveNumberLimits,
	upsertActiveNumberLimit,
} from "./service";

const numberLimitSchema = z.object({
	isBlocked: z.boolean().optional(),
	maxBet: z.number().int().positive().nullable().optional(),
	perNumberCap: z.number().int().positive().nullable().optional(),
});

export const registerBetNumberLimitRoutes = (app: Hono) => {
	app.get("/admin/bet-limits/numbers", requireRole("viewer"), async (c) =>
		ok(c, await listActiveNumberLimits()),
	);

	app.get("/admin/bet-limits/numbers/:number", requireRole("viewer"), async (c) => {
		const number = twoDigitNumberSchema.parse(c.req.param("number"));
		return ok(c, await getActiveNumberLimit(number));
	});

	app.put("/admin/bet-limits/numbers/:number", requireRole("admin"), async (c) => {
		const actor = getActor(c);
		const number = twoDigitNumberSchema.parse(c.req.param("number"));
		const body = await parseJson(c, numberLimitSchema);
		const limit = await upsertActiveNumberLimit(number, body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, limit);
	});

	app.delete(
		"/admin/bet-limits/numbers/:number",
		requireRole("admin"),
		async (c) => {
			const actor = getActor(c);
			const number = twoDigitNumberSchema.parse(c.req.param("number"));
			const limit = await disableActiveNumberLimit(number, {
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			});

			return ok(c, limit);
		},
	);
};
