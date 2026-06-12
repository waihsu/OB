import type { Context } from "hono";
import { unauthorized } from "../../lib/errors";

export const getActor = (c: Context) => {
	const actor = c.get("actor");

	if (!actor) {
		throw unauthorized();
	}

	return actor;
};
