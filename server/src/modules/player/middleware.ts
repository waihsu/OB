import type { MiddlewareHandler } from "hono";
import { unauthorized } from "../../lib/errors";
import { enforceActiveSessionLimit } from "../auth/session-policy";
import { getSessionFromHeaders, playerAuthScope } from "../auth/session";

export const requirePlayerSession: MiddlewareHandler = async (c, next) => {
	const session = await getSessionFromHeaders(c.req.raw.headers, playerAuthScope);

	if (!session?.user?.id) {
		throw unauthorized();
	}

	await enforceActiveSessionLimit({
		currentSessionId: session.session.id,
		ipAddress: c.req.header("x-forwarded-for"),
		scope: "player",
		userAgent: c.req.header("user-agent"),
		userId: session.user.id,
	});

	c.set("playerActor", {
		email: session.user.email,
		name: session.user.name,
		sessionId: session.session.id,
		userId: session.user.id,
	});

	await next();
};
