import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { bets } from "../../database/schema/domain";
import {
	fetchThaiStockLive,
	isThaiStockHoliday,
	type ThaiStockLive,
} from "../thai-stock/service";
import { getMyanmarDateKey, isMyanmarWeekend } from "../thai-stock/calendar";
import { getPlayerMe, listPlayerBets, listPlayerDraws } from "./queries";

type MarketStatus = {
	holidayName?: string;
	state: "holiday" | "live" | "pending" | "result_pending" | "weekend";
};

const getThaiStockMarketStatus = (
	live: ThaiStockLive,
	draws: Awaited<ReturnType<typeof listPlayerDraws>>,
): MarketStatus => {
	const today = getMyanmarDateKey();

	if (isMyanmarWeekend()) return { state: "weekend" };
	if (isThaiStockHoliday(live, today)) {
		return { holidayName: live.holiday.name.trim(), state: "holiday" };
	}

	const todayTwoDDraws = draws.filter(
		(draw) => draw.gameType === "two_d" && getMyanmarDateKey(draw.closeAt) === today,
	);
	if (todayTwoDDraws.some((draw) => draw.status === "closed" && !draw.result)) {
		return { state: "result_pending" };
	}
	if (live.live.date === today && /^\d{2}$/.test(live.live.twod)) {
		return { state: "live" };
	}

	return { state: "pending" };
};

/** Read model assembled for the player home screen. */
export const getPlayerHomeDashboard = async (userId: string) => {
	const todayStart = new Date(`${getMyanmarDateKey()}T00:00:00+06:30`);
	const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60_000);
	const [
		player,
		draws,
		pendingBets,
		recentBets,
		thaiStockLive,
		todaySummary,
		pendingSummary,
	] = await Promise.all([
		getPlayerMe(userId),
		listPlayerDraws({ limit: 8 }),
		listPlayerBets(userId, { limit: 6, status: "pending" }),
		listPlayerBets(userId, { limit: 8 }),
		fetchThaiStockLive(),
		db
			.select({
				ticketCount: sql<number>`count(*)::int`,
				wonTicketCount: sql<number>`count(*) filter (where ${bets.status} = 'won')::int`,
			})
			.from(bets)
			.where(
				and(
					eq(bets.userId, userId),
					gte(bets.createdAt, todayStart),
					lt(bets.createdAt, tomorrowStart),
				),
			),
		db
			.select({
				pendingStake: sql<number>`coalesce(sum(${bets.amount}), 0)::int`,
				potentialPayout: sql<number>`coalesce(sum(${bets.payout}), 0)::int`,
			})
			.from(bets)
			.where(and(eq(bets.userId, userId), eq(bets.status, "pending"))),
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
		marketStatus: getThaiStockMarketStatus(thaiStockLive, draws),
	};
};
