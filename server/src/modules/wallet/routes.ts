import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import {
	paginationQuerySchema,
	parseJson,
	parseQuery,
	positiveIntSchema,
} from "../../lib/validation";
import { getActor } from "../admin/utils";
import { requirePermission } from "../admin/middleware";
import { adjustWallet, listLedgerEntries } from "./service";

const adjustmentSchema = z.object({
	amount: positiveIntSchema,
	idempotencyKey: z.string().min(8).max(120),
	note: z.string().max(500).optional(),
	type: z.enum(["credit", "debit"]),
});

const ledgerQuerySchema = paginationQuerySchema.extend({
	referenceId: z.string().optional(),
	referenceType: z.string().optional(),
	type: z
		.enum([
			"manual_credit",
			"manual_debit",
			"bet_debit",
			"bet_refund",
			"settlement_credit",
		])
		.optional(),
	userId: z.string().optional(),
});

export const registerWalletRoutes = (app: Hono) => {
	app.post("/admin/wallets/:userId/adjust", requirePermission("wallet.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, adjustmentSchema);
		const result = await adjustWallet({
			actorUserId: actor.userId,
			amount: body.amount,
			idempotencyKey: body.idempotencyKey,
			ipAddress: c.req.header("x-forwarded-for"),
			note: body.note,
			type: body.type,
			userAgent: c.req.header("user-agent"),
			userId: c.req.param("userId"),
		});

		return ok(c, result, 201);
	});

	app.get("/admin/ledger", requirePermission("wallet.read"), async (c) => {
		const query = parseQuery(c, ledgerQuerySchema);
		const entries = await listLedgerEntries(query);

		return ok(c, entries);
	});
};
