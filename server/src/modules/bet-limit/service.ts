import { desc, eq, ne } from "drizzle-orm";
import { db } from "../../database/postgres";
import { betLimits } from "../../database/schema/domain";
import { notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { publishPlayerResources } from "../player/events";
import { writeAuditLog } from "../audit/service";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

const defaultBetLimitValues = {
	defaultOdds: 80,
	isActive: true,
	maxBet: 100_000,
	minBet: 100,
	perNumberCap: 1_000_000,
} as const;

export const getActiveBetLimitConfig = async () => {
	const [limit] = await db
		.select()
		.from(betLimits)
		.where(eq(betLimits.isActive, true))
		.orderBy(desc(betLimits.updatedAt))
		.limit(1);

	if (!limit) {
		return {
			createdAt: null,
			defaultOdds: defaultBetLimitValues.defaultOdds,
			id: null,
			isActive: true,
			maxBet: defaultBetLimitValues.maxBet,
			minBet: defaultBetLimitValues.minBet,
			perNumberCap: defaultBetLimitValues.perNumberCap,
			updatedAt: null,
		};
	}

	return limit;
};

export const upsertActiveBetLimit = async (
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
		.where(eq(betLimits.isActive, true))
		.orderBy(desc(betLimits.updatedAt))
		.limit(1);

	const result = await db.transaction(async (tx) => {
		if (existing) {
			await tx
				.update(betLimits)
				.set({
					isActive: false,
					updatedAt: new Date(),
				})
				.where(ne(betLimits.id, existing.id));
		}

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
				metadata: input,
				userAgent: meta.userAgent,
			},
			tx,
		);

		return limit;
	});

	publishPlayerResources(["betLimit"]);

	return result;
};
