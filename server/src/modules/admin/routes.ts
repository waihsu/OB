import type { Hono } from "hono";
import { registerAuditRoutes } from "../audit/routes";
import { registerBetRoutes } from "../bet/routes";
import { registerBetLimitRoutes } from "../bet-limit/routes";
import { registerBetNumberLimitRoutes } from "../bet-number-limit/routes";
import { registerDrawRoutes } from "../draw/routes";
import { registerReportRoutes } from "../report/routes";
import { registerRealtimeRoutes } from "../realtime/routes";
import { registerSettlementRoutes } from "../settlement/routes";
import { registerWalletRequestRoutes } from "../wallet-request/routes";
import { registerWalletRoutes } from "../wallet/routes";
import { registerTreasuryRoutes } from "../treasury/routes";
import { registerProfileRoutes } from "./profile-routes";

export const registerAdminRoutes = (app: Hono) => {
	registerProfileRoutes(app);
	registerAuditRoutes(app);
	registerBetRoutes(app);
	registerBetLimitRoutes(app);
	registerBetNumberLimitRoutes(app);
	registerDrawRoutes(app);
	registerReportRoutes(app);
	registerRealtimeRoutes(app);
	registerSettlementRoutes(app);
	registerWalletRequestRoutes(app);
	registerWalletRoutes(app);
	registerTreasuryRoutes(app);
};
