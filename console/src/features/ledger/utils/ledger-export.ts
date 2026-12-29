import type { LedgerEntry } from "@/entities/operations/types";
import { downloadCsv } from "@/shared/export/csv";

export const exportLedgerRows = (rows: LedgerEntry[]) => {
	downloadCsv(
		"ledger.csv",
		[
			"id",
			"userId",
			"type",
			"amount",
			"balanceAfter",
			"referenceType",
			"referenceId",
			"createdByUserId",
			"createdAt",
			"note",
		],
		rows.map((entry) => [
			entry.id,
			entry.userId,
			entry.type,
			entry.amount,
			entry.balanceAfter,
			entry.referenceType,
			entry.referenceId,
			entry.createdByUserId,
			entry.createdAt,
			entry.note,
		]),
	);
};
