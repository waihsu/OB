import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { parseJson, parseQuery } from "../../lib/validation";
import { requirePermission } from "../admin/middleware";
import { getActor } from "../admin/utils";
import { signOffDailyReport } from "./commands";
import {
	getDailyReport,
	getDailyReportSignoff,
	getFinanceTrend,
} from "./queries";

const dailyReportQuerySchema = z.object({
	endAt: z.coerce.date(),
	startAt: z.coerce.date(),
});
const reportDateSchema = z.object({
	reportDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
const financeTrendSchema = z.object({ days: z.coerce.number().int().min(7).max(90).default(30) });
const dailyReportSignoffSchema = dailyReportQuerySchema.extend({
	note: z.string().max(500).optional(),
	reportDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const registerReportRoutes = (app: Hono) => {
	app.get("/admin/reports/daily", requirePermission("report.read"), async (c) => {
		const query = parseQuery(c, dailyReportQuerySchema);
		return ok(c, await getDailyReport(query));
	});
	app.get("/admin/reports/finance-trend", requirePermission("report.read"), async (c) => {
		const query = parseQuery(c, financeTrendSchema);
		return ok(c, await getFinanceTrend(query.days));
	});

	app.get("/admin/reports/daily/signoff", requirePermission("report.read"), async (c) => {
		const query = parseQuery(c, reportDateSchema);
		return ok(c, await getDailyReportSignoff(query.reportDate));
	});

	app.post("/admin/reports/daily/signoff", requirePermission("report.signoff"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, dailyReportSignoffSchema);

		return ok(
			c,
			await signOffDailyReport(body, {
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			}),
			201,
		);
	});
};
