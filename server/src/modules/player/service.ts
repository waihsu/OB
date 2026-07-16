import { and, desc, eq, gte, lt, ne, or, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { account, session, user } from "../../database/schema/auth";
import { bets, draws, wallets } from "../../database/schema/domain";
import { badRequest, conflict, notFound, unauthorized } from "../../lib/errors";
import { writeAuditLog } from "../audit/service";
import { hashPassword, verifyPassword } from "../auth/password";
import { getActiveBetLimitConfig } from "../bet-limit/service";
import { cancelBet, listBets, placeBet, placeBets } from "../bet/service";
import { fetchThaiStockLive } from "../thai-stock/service";
import { getMyanmarDateKey } from "../thai-stock/calendar";
import {
	cancelWalletRequest,
	createWalletRequest,
	listPlayerWalletRequests,
} from "../wallet-request/service";
import { listLedgerEntries } from "../wallet/service";

type RequestMeta = {
	ipAddress?: string | null;
	userAgent?: string | null;
	userId: string;
};

export const getPlayerMe = async (userId: string) => {
	const [player] = await db
		.select({
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			userId: user.id,
			walletBalance: wallets.balance,
		})
		.from(user)
		.leftJoin(wallets, eq(wallets.userId, user.id))
		.where(eq(user.id, userId))
		.limit(1);

	if (!player) {
		throw notFound("Player not found");
	}

	return player;
};

export const updatePlayerProfile = async (
	userId: string,
	input: {
		name: string;
	},
	meta: Pick<RequestMeta, "ipAddress" | "userAgent"> = {},
) => {
	const name = input.name.trim();

	if (name.length < 2) {
		throw badRequest("Name must be at least 2 characters");
	}

	const [updatedUser] = await db
		.update(user)
		.set({
			name,
			updatedAt: new Date(),
		})
		.where(eq(user.id, userId))
		.returning({ id: user.id });

	if (!updatedUser) {
		throw notFound("Player not found");
	}

	await writeAuditLog({
		action: "player.profile.update",
		actorUserId: userId,
		entityId: userId,
		entityType: "player_account",
		ipAddress: meta.ipAddress,
		metadata: { fields: ["name"] },
		userAgent: meta.userAgent,
	});

	return getPlayerMe(userId);
};

export const getPlayerSecuritySummary = async (userId: string) => {
	const [player, accounts] = await Promise.all([
		db
			.select({
				email: user.email,
				emailVerified: user.emailVerified,
				updatedAt: user.updatedAt,
			})
			.from(user)
			.where(eq(user.id, userId))
			.limit(1)
			.then((rows) => rows[0]),
		db
			.select({
				providerId: account.providerId,
			})
			.from(account)
			.where(eq(account.userId, userId)),
	]);

	if (!player) {
		throw notFound("Player not found");
	}

	return {
		email: player.email,
		emailVerified: player.emailVerified,
		hasPassword: accounts.some((row) => row.providerId === "credential"),
		linkedProviders: accounts
			.map((row) => row.providerId)
			.filter((provider, index, providers) => providers.indexOf(provider) === index),
		updatedAt: player.updatedAt,
	};
};

export const changePlayerPassword = async (
	userId: string,
	input: {
		currentPassword: string;
		newPassword: string;
	},
	meta: Pick<RequestMeta, "ipAddress" | "userAgent"> = {},
) => {
	if (input.newPassword.length < 8) {
		throw badRequest("New password must be at least 8 characters");
	}

	if (input.currentPassword === input.newPassword) {
		throw badRequest("New password must be different from the current password");
	}

	const [credentialAccount] = await db
		.select({
			id: account.id,
			password: account.password,
		})
		.from(account)
		.where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
		.limit(1);

	if (!credentialAccount?.password) {
		throw conflict("Password sign-in is not enabled for this account");
	}

	const isCurrentPasswordValid = await verifyPassword({
		hash: credentialAccount.password,
		password: input.currentPassword,
	});

	if (!isCurrentPasswordValid) {
		throw unauthorized("Current password is incorrect");
	}

	const passwordHash = await hashPassword(input.newPassword);

	await db
		.update(account)
		.set({
			password: passwordHash,
			updatedAt: new Date(),
		})
		.where(eq(account.id, credentialAccount.id));

	await writeAuditLog({
		action: "player.password.change",
		actorUserId: userId,
		entityId: userId,
		entityType: "player_account",
		ipAddress: meta.ipAddress,
		userAgent: meta.userAgent,
	});

	return {
		changed: true,
	};
};

export const listPlayerSessions = async (
	userId: string,
	currentSessionId: string,
) => {
	const sessions = await db
		.select({
			createdAt: session.createdAt,
			expiresAt: session.expiresAt,
			id: session.id,
			ipAddress: session.ipAddress,
			updatedAt: session.updatedAt,
			userAgent: session.userAgent,
		})
		.from(session)
		.where(eq(session.userId, userId))
		.orderBy(desc(session.updatedAt));

	return sessions.map((row) => ({
		...row,
		isCurrent: row.id === currentSessionId,
	}));
};

export const revokeOtherPlayerSessions = async (
	userId: string,
	currentSessionId: string,
	meta: Pick<RequestMeta, "ipAddress" | "userAgent"> = {},
) => {
	const revokedSessions = await db
		.delete(session)
		.where(and(eq(session.userId, userId), ne(session.id, currentSessionId)))
		.returning({ id: session.id });

	await writeAuditLog({
		action: "player.sessions.revoke_other",
		actorUserId: userId,
		entityId: userId,
		entityType: "player_account",
		ipAddress: meta.ipAddress,
		metadata: {
			revokedCount: revokedSessions.length,
		},
		userAgent: meta.userAgent,
	});

	return {
		revokedCount: revokedSessions.length,
	};
};

export const listPlayerDraws = async (filters: {
	limit?: number;
	offset?: number;
} = {}) => {
	const rows = await db
		.select()
		.from(draws)
		.where(
			and(
				or(
					eq(draws.status, "open"),
					eq(draws.status, "closed"),
					eq(draws.status, "resulted"),
					eq(draws.status, "settled"),
				),
				or(
					ne(draws.gameType, "two_d"),
					and(
						sql`${draws.name} not like ${"Thai 2D % 11:00 AM"}`,
						sql`${draws.name} not like ${"Thai 2D % 3:00 PM"}`,
						ne(draws.name, "2D 11:00 AM"),
						ne(draws.name, "2D 3:00 PM"),
					),
				),
			),
		)
		.orderBy(desc(draws.closeAt))
		.limit(filters.limit ?? 50)
		.offset(filters.offset ?? 0);

	return rows.map((draw) => {
		if (draw.gameType !== "two_d") {
			return draw;
		}

		const legacyMatch = /^Thai 2D \d{4}-\d{2}-\d{2} (12:01 PM|4:30 PM)$/.exec(
			draw.name,
		);

		if (!legacyMatch) {
			return draw;
		}

		return {
			...draw,
			name: legacyMatch[1] === "12:01 PM" ? "2D 12:00 PM" : "2D 4:30 PM",
		};
	});
};

export const listPlayerBets = async (
	userId: string,
	filters: {
		dateFrom?: Date;
		dateTo?: Date;
		drawId?: string;
		limit?: number;
		offset?: number;
		status?: "pending" | "cancelled" | "won" | "lost";
	},
) => {
	return listBets({
		dateFrom: filters.dateFrom,
		dateTo: filters.dateTo,
		drawId: filters.drawId,
		limit: filters.limit,
		offset: filters.offset,
		status: filters.status,
		userId,
	});
};

export const placePlayerBet = async (
	input: {
		amount: number;
		drawId: string;
		idempotencyKey?: string;
		number: string;
	},
	meta: RequestMeta,
) =>
	placeBet(
		{
			amount: input.amount,
			drawId: input.drawId,
			idempotencyKey: input.idempotencyKey,
			number: input.number,
			userId: meta.userId,
		},
		{
			actorUserId: meta.userId,
			ipAddress: meta.ipAddress,
			userAgent: meta.userAgent,
		},
	);

export const placePlayerBets = async (
	input: {
		amount: number;
		drawId: string;
		idempotencyKey?: string;
		numbers: string[];
	},
	meta: RequestMeta,
) =>
	placeBets(
		{
			amount: input.amount,
			drawId: input.drawId,
			idempotencyKey: input.idempotencyKey,
			numbers: input.numbers,
			userId: meta.userId,
		},
		{
			actorUserId: meta.userId,
			ipAddress: meta.ipAddress,
			userAgent: meta.userAgent,
		},
	);

export const cancelPlayerBet = async (betId: string, meta: RequestMeta) => {
	const [bet] = await db
		.select()
		.from(bets)
		.where(and(eq(bets.id, betId), eq(bets.userId, meta.userId)))
		.limit(1);

	if (!bet) {
		throw notFound("Bet not found");
	}

	return cancelBet(betId, {
		actorUserId: meta.userId,
		ipAddress: meta.ipAddress,
		userAgent: meta.userAgent,
	});
};

export const listPlayerLedger = async (
	userId: string,
	filters: { limit?: number; offset?: number } = {},
) => listLedgerEntries({ ...filters, userId });

export const getPlayerBetLimit = async (gameType: "two_d" | "three_d") =>
	getActiveBetLimitConfig(gameType);

export const listPlayerWalletRequestHistory = async (
	userId: string,
	filters: { limit?: number; offset?: number } = {},
) => listPlayerWalletRequests(userId, filters);

export const getPlayerHomeDashboard = async (userId: string) => {
	const todayStart = new Date(`${getMyanmarDateKey()}T00:00:00+06:30`);
	const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60_000);
	const [player, draws, pendingBets, recentBets, thaiStockLive, todaySummary, pendingSummary] = await Promise.all([
		getPlayerMe(userId),
		listPlayerDraws({ limit: 8 }),
		listPlayerBets(userId, { limit: 6, status: "pending" }),
		listPlayerBets(userId, { limit: 8 }),
		fetchThaiStockLive(),
		db.select({
			ticketCount: sql<number>`count(*)::int`,
			wonTicketCount: sql<number>`count(*) filter (where ${bets.status} = 'won')::int`,
		}).from(bets).where(and(eq(bets.userId, userId), gte(bets.createdAt, todayStart), lt(bets.createdAt, tomorrowStart))),
		db.select({
			pendingStake: sql<number>`coalesce(sum(${bets.amount}), 0)::int`,
			potentialPayout: sql<number>`coalesce(sum(${bets.payout}), 0)::int`,
		}).from(bets).where(and(eq(bets.userId, userId), eq(bets.status, "pending"))),
	]);

	return {
		player,
		draws,
		pendingBets,
		recentBets,
		summary: {
			pendingStake: pendingSummary[0]?.pendingStake ?? 0,
			potentialPayout: pendingSummary[0]?.potentialPayout ?? 0,
			todayTicketCount: todaySummary[0]?.ticketCount ?? 0,
			wonTicketCount: todaySummary[0]?.wonTicketCount ?? 0,
		},
		thaiStockLive,
	};
};

export const createPlayerWalletRequest = async (
	input: {
		amount: number;
		note?: string;
		type: "deposit" | "withdrawal";
	},
	meta: RequestMeta,
) =>
	createWalletRequest(
		{
			amount: input.amount,
			note: input.note,
			type: input.type,
			userId: meta.userId,
		},
		{
			actorUserId: meta.userId,
			ipAddress: meta.ipAddress,
			userAgent: meta.userAgent,
		},
	);

export const cancelPlayerWalletRequest = async (
	requestId: string,
	meta: RequestMeta,
) =>
	cancelWalletRequest(requestId, {
		actorUserId: meta.userId,
		ipAddress: meta.ipAddress,
		userAgent: meta.userAgent,
	});
