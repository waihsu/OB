import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import {
	paginationQuerySchema,
	parseJson,
	parseQuery,
	positiveIntSchema,
} from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { getPlayerActor } from "../player/utils";
import { requirePlayerSession } from "../player/middleware";
import {
	cancelWalletRequest,
	createWalletRequest,
	reviewWalletRequest,
} from "./commands";
import { listPlayerWalletRequests, listWalletRequests } from "./queries";

const walletRequestCreateSchema = z.object({
	amount: positiveIntSchema,
	idempotencyKey: z.string().min(8).max(120),
	note: z.string().max(500).optional(),
	paymentAccountId: z.string().min(1).optional(),
	paymentAccountName: z.string().max(100).optional(),
	paymentMethod: z.enum(["cash", "kpay", "wavepay"]).default("cash"),
	paymentPhone: z.string().max(30).optional(),
	paymentProofKey: z.string().min(1).max(200).optional(),
	paymentReference: z.string().max(6).optional(),
	senderAccountName: z.string().max(100).optional(),
	senderPhone: z.string().max(30).optional(),
	type: z.enum(["deposit", "withdrawal"]),
});

const walletRequestQuerySchema = paginationQuerySchema.extend({
	paymentReference: z.string().optional(),
	status: z.enum(["pending", "approved", "rejected", "cancelled"]).optional(),
	type: z.enum(["deposit", "withdrawal"]).optional(),
	userId: z.string().optional(),
});

const walletRequestReviewSchema = z.object({
	decision: z.enum(["approve", "reject"]),
	reviewNote: z.string().max(500).optional(),
});

export const registerWalletRequestRoutes = (app: Hono) => {
	app.get("/admin/wallet-requests", requirePermission("wallet.read"), async (c) => {
		const query = parseQuery(c, walletRequestQuerySchema);
		return ok(c, await listWalletRequests(query));
	});

	app.post("/admin/wallet-requests/:id/review", requirePermission("wallet.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, walletRequestReviewSchema);
		const result = await reviewWalletRequest(c.req.param("id"), body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, result);
	});

	app.get("/player/wallet-requests", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const query = parseQuery(c, paginationQuerySchema);
		return ok(c, await listPlayerWalletRequests(actor.userId, query));
	});

	app.post("/player/wallet-requests", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, walletRequestCreateSchema);
		const request = await createWalletRequest(
			{
				amount: body.amount,
				idempotencyKey: body.idempotencyKey,
				note: body.note,
				paymentAccountId: body.paymentAccountId,
				paymentAccountName: body.paymentAccountName,
				paymentMethod: body.paymentMethod,
				paymentPhone: body.paymentPhone,
				paymentProofKey: body.paymentProofKey,
				paymentReference: body.paymentReference,
				senderAccountName: body.senderAccountName,
				senderPhone: body.senderPhone,
				type: body.type,
				userId: actor.userId,
			},
			{
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			},
		);

		return ok(c, request, 201);
	});

	app.post("/player/wallet-requests/:id/cancel", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const request = await cancelWalletRequest(c.req.param("id"), {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, request);
	});
};
