import type { MiddlewareHandler } from "hono";
import { env } from "../../config/env";
import { logger } from "../../lib/logger";

export const loggerMiddleware: MiddlewareHandler = async (c, next) => {
	const startedAt = Date.now();

	await next();
	if (!env.REQUEST_LOGGING_ENABLED) return;

	logger.info("http.request", {
			durationMs: Date.now() - startedAt,
			method: c.req.method,
			path: new URL(c.req.url).pathname,
			requestId: c.get("requestId"),
			status: c.res.status,
			client: c.req.header("x-client") ?? "web",
		});
};
