import type { MiddlewareHandler } from "hono";
import { unauthorized } from "../../lib/errors";
import { appendServerTiming } from "../../http/middleware/server-timing";
import { getSessionFromHeaders, playerAuthScope } from "../auth/session";

export const requirePlayerSession: MiddlewareHandler = async (c, next) => {
	const sessionStartedAt = performance.now();
	const session = await getSessionFromHeaders(c.req.raw.headers, playerAuthScope);
	appendServerTiming(c, "session", sessionStartedAt);

	if (!session?.user?.id) {
		throw unauthorized();
	}

	c.set("playerActor", {
		email: session.user.email,
		name: session.user.name,
		sessionId: session.session.id,
		userId: session.user.id,
	});

	await next();
};
