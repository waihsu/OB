import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { parseJson } from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { getActiveBetLimitConfig, upsertActiveBetLimit } from "./service";

const betLimitSchema = z
	.object({
		defaultOdds: z.number().int().positive(),
		maxBet: z.number().int().positive(),
		minBet: z.number().int().positive(),
		perNumberCap: z.number().int().positive(),
	})
	.refine((value) => value.maxBet >= value.minBet, {
		message: "Max bet must be greater than or equal to min bet",
		path: ["maxBet"],
	});

export const registerBetLimitRoutes = (app: Hono) => {
	app.get("/admin/bet-limits/active", requirePermission("betLimit.read"), async (c) => {
		return ok(c, await getActiveBetLimitConfig());
	});

	app.put("/admin/bet-limits/active", requirePermission("betLimit.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, betLimitSchema);
		const limit = await upsertActiveBetLimit(body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, limit);
	});
};
