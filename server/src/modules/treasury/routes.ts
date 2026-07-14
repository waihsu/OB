import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { paginationQuerySchema, parseJson, parseQuery } from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { listTreasuryAccounts, listTreasuryEntries, listTreasuryReconciliations, postTreasuryEntry, reconcileTreasuryAccount } from "./service";

const postSchema = z.object({ accountId: z.string().min(1), amount: z.number().int().refine((value) => value !== 0), note: z.string().max(500).optional(), type: z.enum(["owner_capital", "expense", "adjustment"]) });
const reconcileSchema = z.object({ accountId: z.string().min(1), statementBalance: z.number().int(), note: z.string().max(500).optional() });
const treasuryHistoryQuerySchema = paginationQuerySchema.extend({ accountId: z.string().min(1).optional() });
export const registerTreasuryRoutes = (app: Hono) => {
	app.get("/admin/treasury/accounts", requirePermission("treasury.read"), async (c) => ok(c, await listTreasuryAccounts()));
	app.get("/admin/treasury/entries", requirePermission("treasury.read"), async (c) => { const query = parseQuery(c, treasuryHistoryQuerySchema); return ok(c, await listTreasuryEntries(query.accountId, query.limit, query.offset)); });
	app.get("/admin/treasury/reconciliations", requirePermission("treasury.read"), async (c) => { const query = parseQuery(c, treasuryHistoryQuerySchema); return ok(c, await listTreasuryReconciliations(query.accountId, query.limit, query.offset)); });
	app.post("/admin/treasury/entries", requirePermission("treasury.write"), async (c) => { const body = await parseJson(c, postSchema); const actor = getActor(c); return ok(c, await postTreasuryEntry({ ...body, actorUserId: actor.userId }), 201); });
	app.post("/admin/treasury/reconciliations", requirePermission("treasury.write"), async (c) => { const body = await parseJson(c, reconcileSchema); const actor = getActor(c); return ok(c, await reconcileTreasuryAccount({ ...body, actorUserId: actor.userId }), 201); });
};
