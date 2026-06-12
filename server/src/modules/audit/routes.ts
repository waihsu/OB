import type { Hono } from "hono";
import { z } from "zod";
import { requireRole } from "../admin/middleware";
import { ok } from "../../http/response";
import { paginationQuerySchema, parseQuery } from "../../lib/validation";
import { listAuditLogs } from "./service";

const auditQuerySchema = paginationQuerySchema.extend({
	action: z.string().optional(),
	actorUserId: z.string().optional(),
	entityId: z.string().optional(),
	entityType: z.string().optional(),
});

export const registerAuditRoutes = (app: Hono) => {
	app.get("/admin/audit", requireRole("viewer"), async (c) => {
		const query = parseQuery(c, auditQuerySchema);
		const logs = await listAuditLogs(query);

		return ok(c, logs);
	});
};
