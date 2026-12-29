import type { LedgerEntry, WalletRequest } from "@/entities/operations/types";

export const getLedgerTotals = (rows: LedgerEntry[]) => ({
	credits: rows
		.filter((entry) => entry.amount > 0)
		.reduce((total, entry) => total + entry.amount, 0),
	debits: rows
		.filter((entry) => entry.amount < 0)
		.reduce((total, entry) => total + Math.abs(entry.amount), 0),
	rows: rows.length,
});

export const getRequestTotals = (rows: WalletRequest[]) => {
	const pending = rows.filter((request) => request.status === "pending");
	const pendingDeposits = pending.filter((request) => request.type === "deposit");
	const pendingWithdrawals = pending.filter(
		(request) => request.type === "withdrawal",
	);

	return {
		pendingDepositAmount: pendingDeposits.reduce(
			(total, request) => total + request.amount,
			0,
		),
		pendingDeposits: pendingDeposits.length,
		pendingWithdrawalAmount: pendingWithdrawals.reduce(
			(total, request) => total + request.amount,
			0,
		),
		pendingWithdrawals: pendingWithdrawals.length,
	};
};
