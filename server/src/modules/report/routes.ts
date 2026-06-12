import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { parseQuery } from "../../lib/validation";
import { requireRole } from "../admin/middleware";
import { getDailyReport } from "./service";

const dailyReportQuerySchema = z.object({
	endAt: z.coerce.date(),
	startAt: z.coerce.date(),
});

export const registerReportRoutes = (app: Hono) => {
	app.get("/admin/reports/daily", requireRole("viewer"), async (c) => {
		const query = parseQuery(c, dailyReportQuerySchema);
		return ok(c, await getDailyReport(query));
	});
};
