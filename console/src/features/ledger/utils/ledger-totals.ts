import type { LedgerEntry } from "@/entities/operations/types";

export const getLedgerTotals = (rows: LedgerEntry[]) => ({
	credits: rows
		.filter((entry) => entry.amount > 0)
		.reduce((total, entry) => total + entry.amount, 0),
	debits: rows
		.filter((entry) => entry.amount < 0)
		.reduce((total, entry) => total + entry.amount, 0),
	rows: rows.length,
});
