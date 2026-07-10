import { Hono } from "hono";
import { errorHandler } from "./http/errors";
import { corsMiddleware } from "./http/middleware/cors";
import { loggerMiddleware } from "./http/middleware/logger";
import { rateLimitMiddleware } from "./http/middleware/rate-limit";
import { requestContextMiddleware } from "./http/middleware/request-context";
import { securityHeadersMiddleware } from "./http/middleware/security-headers";
import { serverTimingMiddleware } from "./http/middleware/server-timing";
import { registerAdminRoutes } from "./modules/admin/routes";
import { registerAuthRoutes } from "./modules/auth/routes";
import { registerHealthRoutes } from "./modules/health/routes";
import { registerPaymentAccountRoutes } from "./modules/payment-account/routes";
import { registerPlayerRoutes } from "./modules/player/routes";
import { registerRootRoutes } from "./modules/root/routes";
import { registerSupportChatRoutes } from "./modules/support-chat/routes";
import { registerUploadRoutes } from "./modules/upload/routes";

export const createApp = () => {
	const app = new Hono();

	app.onError(errorHandler);
	app.use("*", requestContextMiddleware);
	app.use("*", serverTimingMiddleware);
	app.use("*", securityHeadersMiddleware);
	app.use("*", loggerMiddleware);
	app.use("*", corsMiddleware);
	app.use("*", rateLimitMiddleware);

	registerAuthRoutes(app);
	registerAdminRoutes(app);
	registerPlayerRoutes(app);
	registerPaymentAccountRoutes(app);
	registerUploadRoutes(app);
	registerSupportChatRoutes(app);
	registerHealthRoutes(app);
	registerRootRoutes(app);

	return app;
};

export type App = ReturnType<typeof createApp>;
