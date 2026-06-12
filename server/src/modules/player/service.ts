import { and, desc, eq, or } from "drizzle-orm";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import { bets, draws, wallets } from "../../database/schema/domain";
import { notFound } from "../../lib/errors";
import { getActiveBetLimitConfig } from "../bet-limit/service";
import { cancelBet, listBets, placeBet, placeBets } from "../bet/service";
import { closeExpiredOpenDraws } from "../draw/service";
import { ensureThaiStockDailyDrawSchedule, fetchThaiStockLive } from "../thai-stock/service";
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
			createdAt: user.createdAt,
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			updatedAt: user.updatedAt,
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

export const listPlayerDraws = async (filters: {
	limit?: number;
	offset?: number;
} = {}) => {
	await ensureThaiStockDailyDrawSchedule();
	await closeExpiredOpenDraws();

	return db
		.select()
		.from(draws)
		.where(
			or(
				eq(draws.status, "open"),
				eq(draws.status, "closed"),
				eq(draws.status, "resulted"),
				eq(draws.status, "settled"),
			),
		)
		.orderBy(desc(draws.closeAt))
		.limit(filters.limit ?? 50)
		.offset(filters.offset ?? 0);
};

export const listPlayerBets = async (
	userId: string,
	filters: {
		drawId?: string;
		limit?: number;
		offset?: number;
		status?: "pending" | "cancelled" | "won" | "lost";
	},
) => {
	return listBets({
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

export const getPlayerBetLimit = async () => getActiveBetLimitConfig();

export const listPlayerWalletRequestHistory = async (
	userId: string,
	filters: { limit?: number; offset?: number } = {},
) => listPlayerWalletRequests(userId, filters);

export const getPlayerHomeDashboard = async (userId: string) => {
	const [player, draws, pendingBets, recentBets, thaiStockLive] = await Promise.all([
		getPlayerMe(userId),
		listPlayerDraws({ limit: 30 }),
		listPlayerBets(userId, { limit: 6, status: "pending" }),
		listPlayerBets(userId, { limit: 8 }),
		fetchThaiStockLive(),
	]);

	// Do not persist live values to the DB. Overlay live `twod` into the
	// returned draws array so the UI can display the live 2D number in
	// real-time without changing draw status.
	const drawsCopy = draws.map((d) => ({ ...d }));
	try {
		const liveTwod = thaiStockLive?.live?.twod;
		if (typeof liveTwod === "string" && /^[0-9]{2}$/.test(liveTwod)) {
			const now = Date.now();

			// Prefer the next open Thai 2D draw (closest upcoming close time).
			const openDraw = drawsCopy
				.filter((d) => d.name.startsWith("Thai 2D") && d.status === "open")
				.sort((a, b) => Date.parse(a.closeAt) - Date.parse(b.closeAt))[0];

			if (openDraw) {
				openDraw.result = liveTwod;
			} else {
				// Fallback: any Thai 2D draw within ~45 minutes of now.
				const nearby = drawsCopy.find((d) =>
					d.name.startsWith("Thai 2D") && Math.abs(Date.parse(d.closeAt) - now) < 45 * 60_000,
				);

				if (nearby) {
					nearby.result = liveTwod;
				}
			}
		}
	} catch (err) {
		// Overlay is best-effort; swallow errors so dashboard still returns.
		// (No DB writes here.)
	}

	return {
		player,
		draws: drawsCopy,
		pendingBets,
		recentBets,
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
