import type { Context } from "hono";
import { unauthorized } from "../../lib/errors";

export const getPlayerActor = (c: Context) => {
	const actor = c.get("playerActor");

	if (!actor) {
		throw unauthorized();
	}

	return actor as {
		email: string;
		name: string;
		sessionId: string;
		userId: string;
	};
};
