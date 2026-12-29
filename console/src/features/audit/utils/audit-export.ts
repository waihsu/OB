import type { AuditLog } from "@/entities/operations/types";
import { downloadCsv } from "@/shared/export/csv";
import { formatMetadata } from "./audit-formatters";

export const exportAuditRows = (rows: AuditLog[]) => {
	downloadCsv(
		"audit.csv",
		[
			"id",
			"action",
			"actorUserId",
			"entityType",
			"entityId",
			"createdAt",
			"ipAddress",
			"userAgent",
			"metadata",
		],
		rows.map((log) => [
			log.id,
			log.action,
			log.actorUserId,
			log.entityType,
			log.entityId,
			log.createdAt,
			log.ipAddress,
			log.userAgent,
			formatMetadata(log.metadata),
		]),
	);
};
