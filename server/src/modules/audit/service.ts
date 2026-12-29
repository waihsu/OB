import { and, desc, eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { auditLogs } from "../../database/schema/domain";
import { createId } from "../../lib/ids";
import { logError } from "../../lib/logger";
import {
	createAdminEventFromAudit,
	publishAdminEvent,
} from "../realtime/events";

type AuditInput = {
	action: string;
	actorUserId?: string | null;
	entityId: string;
	entityType: string;
	ipAddress?: string | null;
	metadata?: unknown;
	userAgent?: string | null;
};

type AuditWriter = Pick<typeof db, "insert">;

const normalizeActorUserId = (actorUserId?: string | null) => {
	if (!actorUserId || actorUserId.startsWith("system:")) {
		return null;
	}

	return actorUserId;
};

export const writeAuditLog = async (
	input: AuditInput,
	executor: AuditWriter = db,
) => {
	try {
		await executor.insert(auditLogs).values({
			action: input.action,
			actorUserId: normalizeActorUserId(input.actorUserId),
			entityId: input.entityId,
			entityType: input.entityType,
			id: createId(),
			ipAddress: input.ipAddress ?? null,
			metadata: input.metadata ?? null,
			userAgent: input.userAgent ?? null,
		});
	} catch (err) {
		logError("audit.write_failed", err, { action: input.action, entityType: input.entityType });
		// swallow errors to avoid crashing callers (especially scheduled jobs)
		return;
	}

	try {
		publishAdminEvent(
			createAdminEventFromAudit({
				action: input.action,
				entityId: input.entityId,
				entityType: input.entityType,
			}),
		);
	} catch (err) {
		logError("audit.realtime_publish_failed", err, { action: input.action, entityType: input.entityType });
	}
};

export const listAuditLogs = async (filters: {
	action?: string;
	actorUserId?: string;
	entityId?: string;
	entityType?: string;
	limit?: number;
	offset?: number;
}) => {
	const conditions = [
		filters.action ? eq(auditLogs.action, filters.action) : undefined,
		filters.actorUserId ? eq(auditLogs.actorUserId, filters.actorUserId) : undefined,
		filters.entityId ? eq(auditLogs.entityId, filters.entityId) : undefined,
		filters.entityType ? eq(auditLogs.entityType, filters.entityType) : undefined,
	].filter(Boolean);

	const rows = await db
		.select()
		.from(auditLogs)
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(auditLogs.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);

	return rows;
};
