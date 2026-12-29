import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import {
	betLimits,
	betNumberLimits,
	bets,
} from "../../database/schema/domain";
import { badRequest, conflict } from "../../lib/errors";
import type { BetGameType } from "../bet-limit/service";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type ActiveBetLimit = Pick<
	typeof betLimits.$inferSelect,
	"defaultOdds" | "gameType" | "maxBet" | "minBet" | "perNumberCap"
>;

export const getActiveBetLimit = async (
	gameType: BetGameType,
): Promise<ActiveBetLimit> => {
	const [limit] = await db
		.select()
		.from(betLimits)
		.where(
			and(eq(betLimits.gameType, gameType), eq(betLimits.isActive, true)),
		)
		.limit(1);

	return (
		limit ?? {
			defaultOdds: gameType === "three_d" ? 500 : 80,
			gameType,
			maxBet: 100_000,
			minBet: 100,
			perNumberCap: 1_000_000,
		}
	);
};

export const validateMinimumBetAmount = (
	amount: number,
	limit: ActiveBetLimit,
) => {
	if (amount < limit.minBet) {
		throw badRequest(
			`Bet amount must be between ${limit.minBet} and ${limit.maxBet}`,
		);
	}
};

export const validateNumberStakeLimit = async (
	tx: Transaction,
	input: {
		amount: number;
		drawId: string;
		includeNumberInMessage?: boolean;
		limit: ActiveBetLimit;
		number: string;
	},
) => {
	const [numberTotal] = await tx
		.select({
			total: sql<number>`coalesce(sum(${bets.amount}), 0)`,
		})
		.from(bets)
		.where(
			and(
				eq(bets.drawId, input.drawId),
				eq(bets.number, input.number),
				eq(bets.status, "pending"),
			),
		);

	const [numberLimit] = await tx
		.select()
		.from(betNumberLimits)
		.where(
			and(
				eq(betNumberLimits.number, input.number),
				eq(betNumberLimits.isActive, true),
			),
		)
		.orderBy(desc(betNumberLimits.updatedAt))
		.limit(1);

	const effectiveMaxBet = numberLimit?.maxBet ?? input.limit.maxBet;
	const effectivePerNumberCap =
		numberLimit?.perNumberCap ?? input.limit.perNumberCap;

	if (numberLimit?.isBlocked) {
		throw conflict(`${input.number} is not available for betting right now`);
	}

	if (input.amount > effectiveMaxBet) {
		const suffix = input.includeNumberInMessage ? ` for ${input.number}` : "";
		throw badRequest(
			`Bet amount must be between ${input.limit.minBet} and ${effectiveMaxBet}${suffix}`,
		);
	}

	if (Number(numberTotal?.total ?? 0) + input.amount > effectivePerNumberCap) {
		const suffix = input.includeNumberInMessage ? ` for ${input.number}` : "";
		throw conflict(`Per-number cap exceeded${suffix}`);
	}
};
