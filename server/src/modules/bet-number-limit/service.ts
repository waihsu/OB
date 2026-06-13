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
		.groupBy(bets.number);

	const exposureByNumber = new Map(
		exposureRows.map((row) => [row.number, Number(row.pendingStake)]),
	);

	return limits.map((limit) => ({
		...limit,
		openPendingStake: exposureByNumber.get(limit.number) ?? 0,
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

export const getPlayerNumberLimit = async (number: string, drawId?: string) => {
	const [globalLimit, numberLimit] = await Promise.all([
		getActiveBetLimitConfig(),
		getActiveNumberLimit(number),
	]);

	const effectiveMaxBet = numberLimit.maxBet ?? globalLimit.maxBet;
	const effectivePerNumberCap =
		numberLimit.perNumberCap ?? globalLimit.perNumberCap;
	let pendingStake = 0;

	if (drawId) {
		const [numberTotal] = await db
			.select({
				total: sql<number>`coalesce(sum(${bets.amount}), 0)::int`,
			})
			.from(bets)
			.where(
				and(
					eq(bets.drawId, drawId),
					eq(bets.number, number),
					eq(bets.status, "pending"),
				),
			);

		pendingStake = Number(numberTotal?.total ?? 0);
	}

	return {
		...numberLimit,
		effectiveMaxBet,
		effectivePerNumberCap,
		pendingStake,
		remainingStake: numberLimit.isBlocked
			? 0
			: Math.max(0, effectivePerNumberCap - pendingStake),
	};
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
