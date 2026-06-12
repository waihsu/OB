import type { Hono } from "hono";
import { ok } from "../../http/response";
import { parseJson } from "../../lib/validation";
import { requireRole } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { requirePlayerSession } from "../player/middleware";
import {
	getPaymentAccounts,
	paymentAccountsSchema,
	updatePaymentAccounts,
} from "./service";

export const registerPaymentAccountRoutes = (app: Hono) => {
	app.get("/admin/payment-accounts", requireRole("viewer"), async (c) => {
		return ok(c, await getPaymentAccounts());
	});

	app.put("/admin/payment-accounts", requireRole("admin"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, paymentAccountsSchema);
		const accounts = await updatePaymentAccounts(body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, accounts);
	});

	app.get("/player/payment-accounts", requirePlayerSession, async (c) => {
		return ok(c, await getPaymentAccounts());
	});
};
