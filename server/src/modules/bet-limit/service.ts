import { and, desc, eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { betLimits } from "../../database/schema/domain";
import { notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { writeAuditLog } from "../audit/service";
import { publishPlayerResources } from "../player/events";

export type BetGameType = "three_d" | "two_d";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

const defaultBetLimitValues: Record<
	BetGameType,
	{
		defaultOdds: number;
		isActive: true;
		maxBet: number;
		minBet: number;
		perNumberCap: number;
	}
> = {
	three_d: {
		defaultOdds: 500,
		isActive: true,
		maxBet: 100_000,
		minBet: 100,
		perNumberCap: 1_000_000,
	},
	two_d: {
		defaultOdds: 80,
		isActive: true,
		maxBet: 100_000,
		minBet: 100,
		perNumberCap: 1_000_000,
	},
};

export const getDefaultBetLimit = (gameType: BetGameType) =>
	defaultBetLimitValues[gameType];

export const getActiveBetLimitConfig = async (gameType: BetGameType) => {
	const [limit] = await db
		.select()
		.from(betLimits)
		.where(
			and(eq(betLimits.gameType, gameType), eq(betLimits.isActive, true)),
		)
		.orderBy(desc(betLimits.updatedAt))
		.limit(1);

	if (!limit) {
		return {
			createdAt: null,
			defaultOdds: defaultBetLimitValues[gameType].defaultOdds,
			gameType,
			id: null,
			isActive: true,
			maxBet: defaultBetLimitValues[gameType].maxBet,
			minBet: defaultBetLimitValues[gameType].minBet,
			perNumberCap: defaultBetLimitValues[gameType].perNumberCap,
			updatedAt: null,
		};
	}

	return limit;
};

export const upsertActiveBetLimit = async (
	gameType: BetGameType,
	input: {
		defaultOdds: number;
		maxBet: number;
		minBet: number;
		perNumberCap: number;
	},
	meta: RequestMeta,
) => {
	const [existing] = await db
		.select()
		.from(betLimits)
		.where(
			and(eq(betLimits.gameType, gameType), eq(betLimits.isActive, true)),
		)
		.orderBy(desc(betLimits.updatedAt))
		.limit(1);

	const result = await db.transaction(async (tx) => {
		const [limit] = existing
			? await tx
					.update(betLimits)
					.set({
						defaultOdds: input.defaultOdds,
						isActive: true,
						maxBet: input.maxBet,
						minBet: input.minBet,
						perNumberCap: input.perNumberCap,
						updatedAt: new Date(),
					})
					.where(eq(betLimits.id, existing.id))
					.returning()
			: await tx
					.insert(betLimits)
					.values({
						defaultOdds: input.defaultOdds,
						gameType,
						id: createId(),
						isActive: true,
						maxBet: input.maxBet,
						minBet: input.minBet,
						perNumberCap: input.perNumberCap,
					})
					.returning();

		if (!limit) {
			throw notFound("Bet limit could not be saved");
		}

		await writeAuditLog(
			{
				action: "bet.limit.update",
				actorUserId: meta.actorUserId,
				entityId: limit.id,
				entityType: "bet_limit",
				ipAddress: meta.ipAddress,
				metadata: { gameType, ...input },
				userAgent: meta.userAgent,
			},
			tx,
		);

		return limit;
	});

	publishPlayerResources(["betLimit"]);

	return result;
};
