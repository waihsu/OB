import type { MiddlewareHandler } from "hono";

export const loggerMiddleware: MiddlewareHandler = async (c, next) => {
	const startedAt = Date.now();

	await next();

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
