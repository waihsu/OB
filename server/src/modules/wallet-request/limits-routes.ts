import type { Hono } from "hono";
import { ok } from "../../http/response";
import { parseJson } from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { requirePlayerSession } from "../player/middleware";
import { getPlayerActor } from "../player/utils";
import {
	getWalletTransactionLimits,
	updateWalletTransactionLimits,
	walletTransactionLimitsSchema,
} from "./limits";

export const registerWalletLimitRoutes = (app: Hono) => {
	app.get(
		"/admin/wallet-limits",
		requirePermission("paymentAccount.read"),
		async (c) => ok(c, await getWalletTransactionLimits()),
	);

	app.put(
		"/admin/wallet-limits",
		requirePermission("paymentAccount.write"),
		async (c) => {
			const actor = getActor(c);
			const body = await parseJson(c, walletTransactionLimitsSchema);
			return ok(c, await updateWalletTransactionLimits(body, {
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			}));
		},
	);

	app.get("/player/wallet-limits", requirePlayerSession, async (c) => {
		getPlayerActor(c);
		return ok(c, await getWalletTransactionLimits());
	});
};
