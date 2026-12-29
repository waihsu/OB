import { and, desc, eq, ne, or, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { account, session, user } from "../../database/schema/auth";
import { draws, wallets } from "../../database/schema/domain";
import { notFound } from "../../lib/errors";
import { getActiveBetLimitConfig } from "../bet-limit/service";
import { listBets } from "../bet/service";
import { listPlayerWalletRequests } from "../wallet-request/queries";
import { listLedgerEntries } from "../wallet/service";
import type { PlayerBetFilters, PlayerDrawFilters } from "./types";

/** Read-only player account and market projections. */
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
			.select({ providerId: account.providerId })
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

export const listPlayerDraws = async (filters: PlayerDrawFilters = {}) => {
	const rows = await db
		.select()
		.from(draws)
		.where(
			and(
				filters.resultsOnly
					? or(eq(draws.status, "resulted"), eq(draws.status, "settled"))
					: or(
						eq(draws.status, "open"),
						eq(draws.status, "closed"),
						eq(draws.status, "result_pending_review"),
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
		// A result under operational review must remain visible as a closed market,
		// but its unconfirmed value must never reach a player-facing screen.
		if (draw.status === "result_pending_review") {
			return {
				...draw,
				result: null,
				status: "closed" as const,
			};
		}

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
	filters: PlayerBetFilters,
) =>
	listBets({
		dateFrom: filters.dateFrom,
		dateTo: filters.dateTo,
		drawId: filters.drawId,
		limit: filters.limit,
		offset: filters.offset,
		status: filters.status,
		userId,
	});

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
