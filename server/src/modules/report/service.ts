import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import {
	bets,
	draws,
	walletRequests,
} from "../../database/schema/domain";

export type DailyReportRange = {
	endAt: Date;
	startAt: Date;
};

const first = <T>(rows: T[]) => rows[0];

export const getDailyReport = async ({ endAt, startAt }: DailyReportRange) => {
	const betRows = await db
		.select({
			cancelledBets: sql<number>`count(*) filter (where ${bets.status} = 'cancelled')::int`,
			lostBets: sql<number>`count(*) filter (where ${bets.status} = 'lost')::int`,
			pendingBets: sql<number>`count(*) filter (where ${bets.status} = 'pending')::int`,
			totalBets: sql<number>`count(*)::int`,
			totalPayout: sql<number>`coalesce(sum(${bets.payout}), 0)::int`,
			totalStake: sql<number>`coalesce(sum(${bets.amount}), 0)::int`,
			uniqueBetUsers: sql<number>`count(distinct ${bets.userId})::int`,
			wonBets: sql<number>`count(*) filter (where ${bets.status} = 'won')::int`,
		})
		.from(bets)
		.where(and(gte(bets.createdAt, startAt), lt(bets.createdAt, endAt)));

	const walletRows = await db
		.select({
			approvedDeposits: sql<number>`count(*) filter (where ${walletRequests.status} = 'approved' and ${walletRequests.type} = 'deposit')::int`,
			approvedWithdrawals: sql<number>`count(*) filter (where ${walletRequests.status} = 'approved' and ${walletRequests.type} = 'withdrawal')::int`,
			depositAmount: sql<number>`coalesce(sum(${walletRequests.amount}) filter (where ${walletRequests.status} = 'approved' and ${walletRequests.type} = 'deposit'), 0)::int`,
			pendingDeposits: sql<number>`count(*) filter (where ${walletRequests.status} = 'pending' and ${walletRequests.type} = 'deposit')::int`,
			pendingWithdrawals: sql<number>`count(*) filter (where ${walletRequests.status} = 'pending' and ${walletRequests.type} = 'withdrawal')::int`,
			withdrawalAmount: sql<number>`coalesce(sum(${walletRequests.amount}) filter (where ${walletRequests.status} = 'approved' and ${walletRequests.type} = 'withdrawal'), 0)::int`,
		})
		.from(walletRequests)
		.where(
			and(
				gte(sql`coalesce(${walletRequests.reviewedAt}, ${walletRequests.createdAt})`, startAt),
				lt(sql`coalesce(${walletRequests.reviewedAt}, ${walletRequests.createdAt})`, endAt),
			),
		);

	const userRows = await db
		.select({
			newUsers: sql<number>`count(*)::int`,
		})
		.from(user)
		.where(and(gte(user.createdAt, startAt), lt(user.createdAt, endAt)));

	const drawRows = await db
		.select({
			closedDraws: sql<number>`count(*) filter (where ${draws.status} = 'closed')::int`,
			openDraws: sql<number>`count(*) filter (where ${draws.status} = 'open')::int`,
			resultedDraws: sql<number>`count(*) filter (where ${draws.status} = 'resulted')::int`,
			settledToday: sql<number>`count(*) filter (where ${draws.status} = 'settled' and ${draws.settledAt} >= ${startAt} and ${draws.settledAt} < ${endAt})::int`,
		})
		.from(draws);

	const bet = first(betRows);
	const wallet = first(walletRows);
	const users = first(userRows);
	const draw = first(drawRows);

	const totalStake = bet?.totalStake ?? 0;
	const totalPayout = bet?.totalPayout ?? 0;
	const depositAmount = wallet?.depositAmount ?? 0;
	const withdrawalAmount = wallet?.withdrawalAmount ?? 0;

	return {
		bets: {
			cancelled: bet?.cancelledBets ?? 0,
			lost: bet?.lostBets ?? 0,
			pending: bet?.pendingBets ?? 0,
			total: bet?.totalBets ?? 0,
			totalPayout,
			totalStake,
			uniqueUsers: bet?.uniqueBetUsers ?? 0,
			won: bet?.wonBets ?? 0,
		},
		draws: {
			closed: draw?.closedDraws ?? 0,
			open: draw?.openDraws ?? 0,
			resulted: draw?.resultedDraws ?? 0,
			settledToday: draw?.settledToday ?? 0,
		},
		money: {
			approvedDeposits: wallet?.approvedDeposits ?? 0,
			approvedWithdrawals: wallet?.approvedWithdrawals ?? 0,
			depositAmount,
			netCash: depositAmount - withdrawalAmount,
			withdrawalAmount,
		},
		operations: {
			grossGamingResult: totalStake - totalPayout,
			newUsers: users?.newUsers ?? 0,
			pendingDeposits: wallet?.pendingDeposits ?? 0,
			pendingWithdrawals: wallet?.pendingWithdrawals ?? 0,
		},
		range: {
			endAt: endAt.toISOString(),
			startAt: startAt.toISOString(),
		},
	};
};
