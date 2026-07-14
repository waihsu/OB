import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import {
	bets,
	dailyReportSignoffs,
	draws,
	ledgerEntries,
	walletRequests,
	wallets,
	treasuryAccounts,
	treasuryEntries,
	treasuryReconciliations,
} from "../../database/schema/domain";
import { conflict } from "../../lib/errors";
import { writeAuditLog } from "../audit/service";

export type DailyReportRange = {
	endAt: Date;
	startAt: Date;
};

type SignoffMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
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
			pendingWithdrawalAmount: sql<number>`coalesce(sum(${walletRequests.amount}) filter (where ${walletRequests.status} = 'pending' and ${walletRequests.type} = 'withdrawal'), 0)::int`,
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

	const ledgerRows = await db
		.select({
			betDebits: sql<number>`abs(coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.type} = 'bet_debit'), 0))::int`,
			betRefunds: sql<number>`coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.type} = 'bet_refund'), 0)::int`,
			ledgerCredits: sql<number>`coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.amount} > 0), 0)::int`,
			ledgerDebits: sql<number>`abs(coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.amount} < 0), 0))::int`,
			manualCredits: sql<number>`coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.type} = 'manual_credit'), 0)::int`,
			manualDebits: sql<number>`abs(coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.type} = 'manual_debit'), 0))::int`,
			netLedgerMovement: sql<number>`coalesce(sum(${ledgerEntries.amount}), 0)::int`,
			settlementCredits: sql<number>`coalesce(sum(${ledgerEntries.amount}) filter (where ${ledgerEntries.type} = 'settlement_credit'), 0)::int`,
		})
		.from(ledgerEntries)
		.where(
			and(
				gte(ledgerEntries.createdAt, startAt),
				lt(ledgerEntries.createdAt, endAt),
			),
		);

	const walletRowsTotal = await db
		.select({
			walletLiability: sql<number>`coalesce(sum(${wallets.balance}), 0)::int`,
		})
		.from(wallets);

	// This is deliberately calculated from every still-open bet, not only the
	// selected report day. It answers the operational question: if all pending
	// tickets won, how much could the platform still owe right now?
	const exposureRows = await db
		.select({
			pendingMaxPayout: sql<number>`coalesce(sum(${bets.amount} * ${bets.odds}), 0)::int`,
		})
		.from(bets)
		.where(eq(bets.status, "pending"));
	const treasuryRows = await db
		.select({ actualCash: sql<number>`coalesce(sum(${treasuryAccounts.balance}), 0)::int` })
		.from(treasuryAccounts)
		.where(eq(treasuryAccounts.isActive, true));
	const [latestReconciliation] = await db
		.select({ discrepancy: treasuryReconciliations.discrepancy, recordedAt: treasuryReconciliations.recordedAt })
		.from(treasuryReconciliations)
		.orderBy(sql`${treasuryReconciliations.recordedAt} desc`)
		.limit(1);

	const bet = first(betRows);
	const wallet = first(walletRows);
	const users = first(userRows);
	const draw = first(drawRows);
	const ledger = first(ledgerRows);
	const walletTotal = first(walletRowsTotal);
	const exposure = first(exposureRows);
	const treasury = first(treasuryRows);

	const totalStake = bet?.totalStake ?? 0;
	const totalPayout = bet?.totalPayout ?? 0;
	const depositAmount = wallet?.depositAmount ?? 0;
	const withdrawalAmount = wallet?.withdrawalAmount ?? 0;
	const pendingWithdrawalAmount = wallet?.pendingWithdrawalAmount ?? 0;
	const actualCash = treasury?.actualCash ?? 0;
	const walletLiability = walletTotal?.walletLiability ?? 0;
	const pendingMaxPayout = exposure?.pendingMaxPayout ?? 0;

	return {
		accounting: {
			betDebits: ledger?.betDebits ?? 0,
			betRefunds: ledger?.betRefunds ?? 0,
			ledgerCredits: ledger?.ledgerCredits ?? 0,
			ledgerDebits: ledger?.ledgerDebits ?? 0,
			manualCredits: ledger?.manualCredits ?? 0,
			manualDebits: ledger?.manualDebits ?? 0,
			netLedgerMovement: ledger?.netLedgerMovement ?? 0,
			settlementCredits: ledger?.settlementCredits ?? 0,
			walletLiability,
		},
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
			pendingMaxPayout,
			pendingWithdrawalAmount,
			pendingWithdrawals: wallet?.pendingWithdrawals ?? 0,
			safeBuffer: actualCash - walletLiability - pendingWithdrawalAmount - pendingMaxPayout,
		},
		treasury: { actualCash, latestReconciliationDiscrepancy: latestReconciliation?.discrepancy ?? null, latestReconciledAt: latestReconciliation?.recordedAt?.toISOString() ?? null },
		range: {
			endAt: endAt.toISOString(),
			startAt: startAt.toISOString(),
		},
	};
};

export const getFinanceTrend = async (days: number) => {
	const startAt = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
	return db
		.select({
			date: sql<string>`to_char(${treasuryEntries.createdAt} at time zone 'Asia/Yangon', 'YYYY-MM-DD')`,
			deposits: sql<number>`coalesce(sum(${treasuryEntries.amount}) filter (where ${treasuryEntries.type} = 'player_deposit'), 0)::int`,
			withdrawals: sql<number>`abs(coalesce(sum(${treasuryEntries.amount}) filter (where ${treasuryEntries.type} = 'player_withdrawal'), 0))::int`,
			netCashFlow: sql<number>`coalesce(sum(${treasuryEntries.amount}), 0)::int`,
		})
		.from(treasuryEntries)
		.where(gte(treasuryEntries.createdAt, startAt))
		.groupBy(sql`to_char(${treasuryEntries.createdAt} at time zone 'Asia/Yangon', 'YYYY-MM-DD')`)
		.orderBy(sql`to_char(${treasuryEntries.createdAt} at time zone 'Asia/Yangon', 'YYYY-MM-DD')`);
};

export const getDailyReportSignoff = async (reportDate: string) => {
	const [signoff] = await db
		.select()
		.from(dailyReportSignoffs)
		.where(eq(dailyReportSignoffs.reportDate, reportDate))
		.limit(1);

	return signoff ?? null;
};

export const signOffDailyReport = async (
	input: DailyReportRange & {
		note?: string;
		reportDate: string;
	},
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
