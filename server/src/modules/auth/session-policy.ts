import { and, desc, eq, inArray } from "drizzle-orm";
import { env } from "../../config/env";
import { db } from "../../database/postgres";
import { session } from "../../database/schema/auth";
import { writeAuditLog } from "../audit/service";

export type SessionPolicyScope = "console" | "player";

const getMaxActiveSessions = (scope: SessionPolicyScope) =>
	scope === "console"
		? env.CONSOLE_MAX_ACTIVE_SESSIONS
		: env.PLAYER_MAX_ACTIVE_SESSIONS;

export const enforceActiveSessionLimit = async ({
	currentSessionId,
	ipAddress,
	scope,
	userAgent,
	userId,
}: {
	currentSessionId: string;
	ipAddress?: string | null;
	scope: SessionPolicyScope;
	userAgent?: string | null;
	userId: string;
}) => {
	const maxActiveSessions = getMaxActiveSessions(scope);

	if (maxActiveSessions <= 0) {
		return { revokedCount: 0 };
	}

	const sessions = await db
		.select({
			id: session.id,
			updatedAt: session.updatedAt,
		})
		.from(session)
		.where(eq(session.userId, userId))
		.orderBy(desc(session.updatedAt));

	if (sessions.length <= maxActiveSessions) {
		return { revokedCount: 0 };
	}

	const keepIds = new Set<string>([currentSessionId]);
	for (const row of sessions) {
		if (keepIds.size >= maxActiveSessions) {
			break;
		}

		keepIds.add(row.id);
	}

	const revokeIds = sessions
		.map((row) => row.id)
		.filter((id) => !keepIds.has(id));

	if (revokeIds.length === 0) {
		return { revokedCount: 0 };
	}

	const revokedSessions = await db
		.delete(session)
		.where(and(eq(session.userId, userId), inArray(session.id, revokeIds)))
		.returning({ id: session.id });

	await writeAuditLog({
		action: "auth.sessions.limit_enforced",
		actorUserId: userId,
		entityId: userId,
		entityType: "auth_session",
		ipAddress,
		metadata: {
			maxActiveSessions,
			revokedCount: revokedSessions.length,
			scope,
		},
		userAgent,
	});

	return { revokedCount: revokedSessions.length };
};
