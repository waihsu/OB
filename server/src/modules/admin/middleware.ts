import type { MiddlewareHandler } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { profiles } from "../../database/schema/domain";
import { forbidden, unauthorized } from "../../lib/errors";
import { enforceActiveSessionLimit } from "../auth/session-policy";
import { consoleAuthScope, getSessionFromHeaders } from "../auth/session";
import { hasPermission, type AdminPermission } from "./permissions";
import { roleRank, type UserRole } from "./types";

const getAdminActorMiddleware =
	(guard: (role: UserRole) => boolean): MiddlewareHandler =>
	async (c, next) => {
		const session = await getSessionFromHeaders(
			c.req.raw.headers,
			consoleAuthScope,
		);

		if (!session?.user?.id) {
			throw unauthorized();
		}

		await enforceActiveSessionLimit({
			currentSessionId: session.session.id,
			ipAddress: c.req.header("x-forwarded-for"),
			scope: "console",
			userAgent: c.req.header("user-agent"),
			userId: session.user.id,
		});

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

		if (!guard(profile.role)) {
			throw forbidden();
		}

		c.set("actor", {
			role: profile.role,
			userId: profile.userId,
		});

		await next();
	};

export const requireRole = (minimumRole: UserRole): MiddlewareHandler =>
	getAdminActorMiddleware(
		(role) => roleRank[role] >= roleRank[minimumRole],
	);

export const requirePermission = (
	permission: AdminPermission,
): MiddlewareHandler =>
	getAdminActorMiddleware((role) => hasPermission(role, permission));
