import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { betNumberLimits, bets, draws } from "../../database/schema/domain";
import { createId } from "../../lib/ids";
import { writeAuditLog } from "../audit/service";
import { getActiveBetLimitConfig } from "../bet-limit/service";
import { publishPlayerResources } from "../player/events";
import { notFound } from "../../lib/errors";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

export const listActiveNumberLimits = async () => {
	const limits = await db
		.select()
		.from(betNumberLimits)
		.where(eq(betNumberLimits.isActive, true))
		.orderBy(asc(betNumberLimits.number));

	if (limits.length === 0) {
		return [];
	}

	const numbers = limits.map((limit) => limit.number);
	const exposureRows = await db
		.select({
			number: bets.number,
			pendingStake: sql<number>`coalesce(sum(${bets.amount}), 0)::int`,
		})
		.from(bets)
		.innerJoin(
			draws,
			and(
				eq(draws.id, bets.drawId),
				eq(draws.status, "open"),
				gt(draws.closeAt, new Date()),
			),
		)
		.where(and(inArray(bets.number, numbers), eq(bets.status, "pending")))
		.groupBy(bets.number, bets.drawId);

	const peakExposureByNumber = new Map<string, number>();
	for (const row of exposureRows) {
		const pendingStake = Number(row.pendingStake);
		peakExposureByNumber.set(
			row.number,
			Math.max(peakExposureByNumber.get(row.number) ?? 0, pendingStake),
		);
	}

	return limits.map((limit) => ({
		...limit,
		openPendingStake: peakExposureByNumber.get(limit.number) ?? 0,
	}));
};

export const getActiveNumberLimit = async (number: string) => {
	const [limit] = await db
		.select()
		.from(betNumberLimits)
		.where(
			and(eq(betNumberLimits.number, number), eq(betNumberLimits.isActive, true)),
		)
		.orderBy(desc(betNumberLimits.updatedAt))
		.limit(1);

	return (
		limit ?? {
			createdAt: null,
			id: null,
			isBlocked: false,
			isActive: true,
			maxBet: null,
			number,
			perNumberCap: null,
			updatedAt: null,
		}
	);
};

const createDefaultNumberLimit = (number: string) => ({
	createdAt: null,
	id: null,
	isBlocked: false,
	isActive: true,
	maxBet: null,
	number,
	perNumberCap: null,
	updatedAt: null,
});

export const getPlayerNumberLimits = async (
	numbers: string[],
	drawId?: string,
) => {
	const uniqueNumbers = [...new Set(numbers)];

	if (uniqueNumbers.length === 0) {
		return [];
	}

	const [draw] = drawId
		? await db
				.select({ gameType: draws.gameType })
				.from(draws)
				.where(eq(draws.id, drawId))
				.limit(1)
		: [];
	const gameType = draw?.gameType ?? "two_d";

	const [globalLimit, numberLimits, pendingStakeRows] = await Promise.all([
		getActiveBetLimitConfig(gameType),
		db
			.select()
			.from(betNumberLimits)
			.where(
				and(
					inArray(betNumberLimits.number, uniqueNumbers),
					eq(betNumberLimits.isActive, true),
				),
			)
			.orderBy(desc(betNumberLimits.updatedAt)),
		drawId
			? db
					.select({
						number: bets.number,
						total: sql<number>`coalesce(sum(${bets.amount}), 0)::int`,
					})
					.from(bets)
					.where(
						and(
							eq(bets.drawId, drawId),
							inArray(bets.number, uniqueNumbers),
							eq(bets.status, "pending"),
						),
					)
					.groupBy(bets.number)
			: Promise.resolve([]),
	]);

	const limitsByNumber = new Map<string, (typeof numberLimits)[number]>();
	for (const limit of numberLimits) {
		if (!limitsByNumber.has(limit.number)) {
			limitsByNumber.set(limit.number, limit);
		}
	}

	const pendingStakeByNumber = new Map(
		pendingStakeRows.map((row) => [row.number, Number(row.total)]),
	);

	return uniqueNumbers.map((number) => {
		const numberLimit = limitsByNumber.get(number) ?? createDefaultNumberLimit(number);
		const effectiveMaxBet = numberLimit.maxBet ?? globalLimit.maxBet;
		const effectivePerNumberCap =
			numberLimit.perNumberCap ?? globalLimit.perNumberCap;
		const pendingStake = pendingStakeByNumber.get(number) ?? 0;

		return {
			...numberLimit,
			effectiveMaxBet,
			effectivePerNumberCap,
			pendingStake,
			remainingStake: numberLimit.isBlocked
				? 0
				: Math.max(0, effectivePerNumberCap - pendingStake),
		};
	});
};

export const getPlayerNumberLimit = async (number: string, drawId?: string) => {
	const [numberLimit] = await getPlayerNumberLimits([number], drawId);

	if (!numberLimit) {
		throw notFound("Number limit not found");
	}

	return numberLimit;
};

export const upsertActiveNumberLimit = async (
	number: string,
	input: {
		isBlocked?: boolean;
		maxBet?: number | null;
		perNumberCap?: number | null;
	},
	meta: RequestMeta,
) => {
	const result = await db.transaction(async (tx) => {
		await tx
			.update(betNumberLimits)
			.set({ isActive: false, updatedAt: new Date() })
			.where(eq(betNumberLimits.number, number));

		const [limit] = await tx
			.insert(betNumberLimits)
			.values({
				id: createId(),
				number,
				isBlocked: input.isBlocked ?? false,
				maxBet: input.maxBet ?? null,
				perNumberCap: input.perNumberCap ?? null,
				isActive: true,
			})
			.returning();

		if (!limit) {
			throw notFound("Per-number limit could not be saved");
		}

		await writeAuditLog(
			{
				action: "bet.number_limit.update",
				actorUserId: meta.actorUserId,
				entityId: limit.id,
				entityType: "bet_number_limit",
				ipAddress: meta.ipAddress,
				metadata: { number, ...input },
				userAgent: meta.userAgent,
			},
			tx,
		);

		return limit;
	});

	publishPlayerResources(["betLimit"]);

	return result;
};

export const disableActiveNumberLimit = async (
	number: string,
	meta: RequestMeta,
) => {
	const result = await db.transaction(async (tx) => {
		const [limit] = await tx
			.update(betNumberLimits)
			.set({ isActive: false, updatedAt: new Date() })
			.where(
				and(
					eq(betNumberLimits.number, number),
					eq(betNumberLimits.isActive, true),
				),
			)
			.returning();

		if (!limit) {
			throw notFound("Active per-number limit not found");
		}

		await writeAuditLog(
			{
				action: "bet.number_limit.disable",
				actorUserId: meta.actorUserId,
				entityId: limit.id,
				entityType: "bet_number_limit",
				ipAddress: meta.ipAddress,
				metadata: { number },
				userAgent: meta.userAgent,
			},
			tx,
		);

		return limit;
	});

	publishPlayerResources(["betLimit"]);

	return result;
};
