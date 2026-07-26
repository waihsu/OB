import type { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { MAX_BET_NUMBERS_PER_BATCH } from "shared";
import { z } from "zod";
import { ok } from "../../http/response";
import { appendServerTiming } from "../../http/middleware/server-timing";
import {
	drawNumberSchema,
	parseJson,
	parseQuery,
	paginationQuerySchema,
	positiveIntSchema,
} from "../../lib/validation";
import { requirePlayerSession } from "./middleware";
import {
	cancelPlayerBet,
	changePlayerPassword,
	placePlayerBet,
	placePlayerBets,
	revokeOtherPlayerSessions,
	updatePlayerProfile,
} from "./commands";
import { getPlayerHomeDashboard } from "./dashboard-query";
import {
	getPlayerBetLimit,
	getPlayerMe,
	getPlayerSecuritySummary,
	listPlayerBets,
	listPlayerDraws,
	listPlayerLedger,
	listPlayerSessions,
} from "./queries";
import {
	getPlayerNumberLimit,
	getPlayerNumberLimits,
} from "../bet-number-limit/service";
import { subscribePlayerEvents } from "./events";
import { getPlayerActor } from "./utils";
import { fetchThaiStockLive } from "../thai-stock/service";
import { registerPlayerPushToken, unregisterPlayerPushToken } from "../push/service";

const placePlayerBetSchema = z.object({
	amount: positiveIntSchema,
	drawId: z.string().min(1),
	idempotencyKey: z.string().min(8).max(120).optional(),
	number: drawNumberSchema,
});

const placePlayerBetsSchema = z.object({
	amount: positiveIntSchema,
	drawId: z.string().min(1),
	idempotencyKey: z.string().min(8).max(120).optional(),
	numbers: z.array(drawNumberSchema).min(1).max(MAX_BET_NUMBERS_PER_BATCH),
});
const betGameTypeSchema = z.enum(["two_d", "three_d"]);

const playerBetQuerySchema = paginationQuerySchema.extend({
	dateFrom: z.coerce.date().optional(),
	dateTo: z.coerce.date().optional(),
	drawId: z.string().optional(),
	status: z.enum(["pending", "cancelled", "won", "lost"]).optional(),
});

const playerListQuerySchema = paginationQuerySchema.extend({
	// Results history must not page through future/open markets before reaching
	// confirmed draws. This keeps the player-facing history small and accurate.
	resultsOnly: z.enum(["true", "false"]).optional().transform((value) => value === "true" ? true : undefined),
});

const playerNumberLimitQuerySchema = z.object({
	drawId: z.string().min(1).optional(),
});

const playerNumberLimitsSchema = z.object({
	drawId: z.string().min(1).optional(),
	numbers: z.array(drawNumberSchema).min(1).max(MAX_BET_NUMBERS_PER_BATCH),
});

const updatePlayerProfileSchema = z.object({
	name: z.string().min(2).max(80),
});

const pushTokenSchema = z.object({
	platform: z.enum(["android", "ios"]),
	token: z.string().min(20).max(300),
});

const changePlayerPasswordSchema = z.object({
	currentPassword: z.string().min(1).max(120),
	newPassword: z.string().min(8).max(120),
});

export const registerPlayerRoutes = (app: Hono) => {
	// This is deliberately a small, read-only public surface for the mobile
	// guest home. Do not add player, wallet, ticket, or bet data here: those
	// remain behind requirePlayerSession below.
	app.get("/public/market", async (c) => {
		const [draws, results] = await Promise.all([
			listPlayerDraws({ limit: 6 }),
			listPlayerDraws({ limit: 4, resultsOnly: true }),
		]);

		let live: Awaited<ReturnType<typeof fetchThaiStockLive>> | null = null;
		try {
			live = await fetchThaiStockLive();
		} catch {
			// The public schedule and official draw results are still useful if the
			// upstream live provider is briefly unavailable.
		}

		return ok(c, {
			live: live
				? {
					date: live.live.date,
					time: live.live.time,
					twod: live.live.twod,
				}
				: null,
			marketNotice: live?.holiday.name.trim() && live.holiday.name.trim().toUpperCase() !== "NULL"
				? { date: live.holiday.date, message: live.holiday.name.trim() }
				: null,
			openMarkets: draws
				.filter((draw) => draw.status === "open" || draw.status === "closed")
				.map((draw) => ({
					closeAt: draw.closeAt,
					gameType: draw.gameType,
					name: draw.name,
					status: draw.status,
				})),
			recentResults: results.map((draw) => ({
				closeAt: draw.closeAt,
				gameType: draw.gameType,
				name: draw.name,
				result: draw.result,
				settledAt: draw.settledAt,
			})),
		});
	});

	app.get("/player/events", requirePlayerSession, (c) => {
		const actor = getPlayerActor(c);

		return streamSSE(c, async (stream) => {
			const unsubscribe = subscribePlayerEvents(actor.userId, (event) => {
				void stream
					.writeSSE({
						data: JSON.stringify(event),
						event: "player-event",
						id: event.id,
					})
					.catch(() => {
						stream.abort();
					});
			});

			stream.onAbort(unsubscribe);

			await stream.writeSSE({
				data: JSON.stringify({ at: new Date().toISOString() }),
				event: "connected",
			});

			while (!stream.aborted) {
				await stream.sleep(25_000);

				if (!stream.aborted) {
					await stream.writeSSE({
						data: JSON.stringify({ at: new Date().toISOString() }),
						event: "heartbeat",
					});
				}
			}

			unsubscribe();
		});
	});

	app.get("/player/me", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const profileStartedAt = performance.now();
		const player = await getPlayerMe(actor.userId);
		appendServerTiming(c, "profile", profileStartedAt);
		return ok(c, player);
	});

	app.patch("/player/me", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, updatePlayerProfileSchema);

		return ok(
			c,
			await updatePlayerProfile(actor.userId, body, {
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			}),
		);
	});

	app.get("/player/me/security", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		return ok(c, await getPlayerSecuritySummary(actor.userId));
	});

	app.post("/player/me/password", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, changePlayerPasswordSchema);

		return ok(
			c,
			await changePlayerPassword(actor.userId, body, {
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			}),
		);
	});

	app.get("/player/me/sessions", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		return ok(c, await listPlayerSessions(actor.userId, actor.sessionId));
	});

	app.post("/player/me/sessions/revoke-others", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);

		return ok(
			c,
			await revokeOtherPlayerSessions(actor.userId, actor.sessionId, {
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			}),
		);
	});

	app.get("/player/dashboard", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		return ok(c, await getPlayerHomeDashboard(actor.userId));
	});

	app.get("/player/draws", requirePlayerSession, async (c) => {
		const query = parseQuery(c, playerListQuerySchema);
		return ok(c, await listPlayerDraws(query));
	});

	app.get("/player/thai-stock/live", requirePlayerSession, async (c) => {
		return ok(c, await fetchThaiStockLive());
	});

	app.get("/player/bets", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const query = parseQuery(c, playerBetQuerySchema);
		return ok(c, await listPlayerBets(actor.userId, query));
	});

	app.post("/player/bets", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, placePlayerBetSchema);
		const result = await placePlayerBet(body, {
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
			userId: actor.userId,
		});

		return ok(c, result, 201);
	});

	app.post("/player/bets/batch", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, placePlayerBetsSchema);
		const result = await placePlayerBets(body, {
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
			userId: actor.userId,
		});

		return ok(c, result, 201);
	});

	app.post("/player/bets/:id/cancel", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const result = await cancelPlayerBet(c.req.param("id"), {
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
			userId: actor.userId,
		});

		return ok(c, result);
	});

	app.get("/player/ledger", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const query = parseQuery(c, playerListQuerySchema);
		return ok(c, await listPlayerLedger(actor.userId, query));
	});

	app.get("/player/bet-limits/active", requirePlayerSession, async (c) => {
		return ok(c, await getPlayerBetLimit("two_d"));
	});

	app.post("/player/push-tokens", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, pushTokenSchema);
		return ok(c, await registerPlayerPushToken({ ...body, userId: actor.userId }));
	});

	app.post("/player/push-tokens/unregister", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const body = await parseJson(c, pushTokenSchema);
		return ok(c, await unregisterPlayerPushToken({ token: body.token, userId: actor.userId }));
	});

	app.get("/player/bet-limits/active/:gameType", requirePlayerSession, async (c) => {
		const gameType = betGameTypeSchema.parse(c.req.param("gameType"));
		return ok(c, await getPlayerBetLimit(gameType));
	});

	app.post("/player/bet-limits/numbers/batch", requirePlayerSession, async (c) => {
		const body = await parseJson(c, playerNumberLimitsSchema);
		return ok(c, await getPlayerNumberLimits(body.numbers, body.drawId));
	});

	app.get("/player/bet-limits/numbers/:number", requirePlayerSession, async (c) => {
		const number = drawNumberSchema.parse(c.req.param("number"));
		const query = parseQuery(c, playerNumberLimitQuerySchema);
		return ok(c, await getPlayerNumberLimit(number, query.drawId));
	});
};
