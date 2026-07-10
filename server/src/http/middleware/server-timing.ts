import type { Context, MiddlewareHandler } from "hono";

const formatDuration = (startedAt: number) =>
	Math.max(0, performance.now() - startedAt).toFixed(1);

export const appendServerTiming = (
	c: Context,
	name: string,
	startedAt: number,
) => {
	const metric = `${name};dur=${formatDuration(startedAt)}`;
	const existing = c.res.headers.get("Server-Timing");

	c.header("Server-Timing", existing ? `${existing}, ${metric}` : metric);
};

export const serverTimingMiddleware: MiddlewareHandler = async (c, next) => {
	const startedAt = performance.now();

	try {
		await next();
	} finally {
		appendServerTiming(c, "app", startedAt);
	}
};
