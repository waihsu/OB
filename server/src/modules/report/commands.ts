import { db } from "../../database/postgres";
import { dailyReportSignoffs } from "../../database/schema/domain";
import { conflict } from "../../lib/errors";
import { writeAuditLog } from "../audit/service";
import {
	getDailyReport,
	getDailyReportSignoff,
	type DailyReportRange,
} from "./queries";

type SignoffMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

/** Captures an immutable daily-report snapshot after the operator signs off. */
export const signOffDailyReport = async (
	input: DailyReportRange & { note?: string; reportDate: string },
	meta: SignoffMeta,
) => {
	const existing = await getDailyReportSignoff(input.reportDate);

	if (existing) {
		throw conflict("Daily report has already been signed off");
	}

	const snapshot = await getDailyReport({
		endAt: input.endAt,
		startAt: input.startAt,
	});
	const [signoff] = await db
		.insert(dailyReportSignoffs)
		.values({
			endAt: input.endAt,
			note: input.note?.trim() || null,
			reportDate: input.reportDate,
			signedByUserId: meta.actorUserId,
			snapshot,
			startAt: input.startAt,
		})
		.returning();

	if (!signoff) {
		throw conflict("Daily report sign-off could not be saved");
	}

	await writeAuditLog({
		action: "report.daily.signoff",
		actorUserId: meta.actorUserId,
		entityId: input.reportDate,
		entityType: "daily_report",
		ipAddress: meta.ipAddress,
		metadata: {
			endAt: input.endAt.toISOString(),
			note: input.note?.trim() || null,
			startAt: input.startAt.toISOString(),
		},
		userAgent: meta.userAgent,
	});

	return signoff;
};
