import type { Bet, WalletRequest } from "@/entities/operations/types";
import {
	HIGH_VALUE_BET_THRESHOLD,
	LARGE_WITHDRAWAL_THRESHOLD,
} from "../types";

export const groupCount = <T,>(
	rows: T[],
	getKey: (row: T) => string | null | undefined,
) => {
	const counts = new Map<string, number>();

	for (const row of rows) {
		const key = getKey(row);

		if (key) {
			counts.set(key, (counts.get(key) ?? 0) + 1);
		}
	}

	return [...counts.entries()]
		.filter(([, count]) => count > 1)
		.sort((a, b) => b[1] - a[1]);
};

export const getHighValueBets = (bets: Bet[]) =>
	bets
		.filter((bet) => bet.amount >= HIGH_VALUE_BET_THRESHOLD)
		.sort((a, b) => b.amount - a.amount)
		.slice(0, 10);

export const getLargeWithdrawals = (requests: WalletRequest[]) =>
	requests
		.filter(
			(request) =>
				request.type === "withdrawal" &&
				request.amount >= LARGE_WITHDRAWAL_THRESHOLD,
		)
		.sort((a, b) => b.amount - a.amount)
		.slice(0, 10);

export const getRepeatedReferences = (requests: WalletRequest[]) =>
	groupCount(requests, (request) => request.paymentReference).slice(0, 10);

export const getRepeatedUsers = (requests: WalletRequest[]) =>
	groupCount(requests, (request) => request.userId).slice(0, 10);
