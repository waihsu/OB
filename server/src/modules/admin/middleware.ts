import type { MiddlewareHandler } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { profiles } from "../../database/schema/domain";
import { forbidden, unauthorized } from "../../lib/errors";
import { consoleAuthScope, getSessionFromHeaders } from "../auth/session";
import { roleRank, type UserRole } from "./types";

export const requireRole = (minimumRole: UserRole): MiddlewareHandler => {
	return async (c, next) => {
		const session = await getSessionFromHeaders(
			c.req.raw.headers,
			consoleAuthScope,
		);

		if (!session?.user?.id) {
			throw unauthorized();
		}

		const [profile] = await db
			.select()
			.from(profiles)
			.where(eq(profiles.userId, session.user.id))
			.limit(1);

		if (!profile) {
			throw forbidden("Admin profile is required");
		}

		if (profile.status !== "active") {
			throw forbidden("Admin profile is not active");
		}

		if (roleRank[profile.role] < roleRank[minimumRole]) {
			throw forbidden();
		}

		c.set("actor", {
			role: profile.role,
			userId: profile.userId,
		});

		await next();
	};
};
