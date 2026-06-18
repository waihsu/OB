import type { MiddlewareHandler } from "hono";
import { env } from "../../config/env";

export const loggerMiddleware: MiddlewareHandler = async (c, next) => {
	const startedAt = Date.now();

	await next();

	if (!env.REQUEST_LOGGING_ENABLED) {
		return;
	}

	console.info(
		JSON.stringify({
			durationMs: Date.now() - startedAt,
			method: c.req.method,
			path: new URL(c.req.url).pathname,
			requestId: c.get("requestId"),
			status: c.res.status,
		}),
	);
};
