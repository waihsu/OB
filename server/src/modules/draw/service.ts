import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { draws } from "../../database/schema/domain";
import { settings } from "../../database/schema/domain";
import { badRequest, conflict, notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { threeDigitNumberSchema, twoDigitNumberSchema } from "../../lib/validation";
import { publishPlayerResources } from "../player/events";
import { writeAuditLog } from "../audit/service";
import { ensureThaiStockDailyDrawSchedule } from "../thai-stock/service";
import { settleDraw } from "../settlement/service";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

type DrawGameType = (typeof draws.$inferSelect)["gameType"];

export const getDrawNumberLength = (gameType: DrawGameType) =>
	gameType === "three_d" ? 3 : 2;

export const validateDrawNumber = (number: string, gameType: DrawGameType) => {
	const schema =
		gameType === "three_d" ? threeDigitNumberSchema : twoDigitNumberSchema;

	return schema.parse(number);
};

type AutoSettleConfig = {
	dryRun: boolean;
	enabled: boolean;
};

const defaultAutoSettleConfig: AutoSettleConfig = {
	dryRun: false,
	enabled: true,
};

const getAutoSettleConfig = (value: unknown): AutoSettleConfig => {
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		return defaultAutoSettleConfig;
	}

	const config = value as Partial<Record<keyof AutoSettleConfig, unknown>>;

	return {
		dryRun:
			typeof config.dryRun === "boolean"
				? config.dryRun
				: defaultAutoSettleConfig.dryRun,
		enabled:
			typeof config.enabled === "boolean"
				? config.enabled
				: defaultAutoSettleConfig.enabled,
	};
};

export const createDraw = async (
	input: {
		closeAt: Date;
		gameType?: DrawGameType;
		name: string;
		openAt: Date;
		status?: "draft" | "open";
	},
	meta: RequestMeta,
) => {
	if (input.closeAt <= input.openAt) {
		throw badRequest("closeAt must be after openAt");
	}

	const [draw] = await db
		.insert(draws)
		.values({
			closeAt: input.closeAt,
			createdByUserId: meta.actorUserId,
			gameType: input.gameType ?? "two_d",
			id: createId(),
			name: input.name,
			openAt: input.openAt,
			status: input.status ?? "open",
		})
		.returning();

	if (!draw) {
		throw conflict("Draw could not be created");
	}

	await writeAuditLog({
		action: "draw.create",
		actorUserId: meta.actorUserId,
		entityId: draw.id,
		entityType: "draw",
		ipAddress: meta.ipAddress,
		metadata: draw,
		userAgent: meta.userAgent,
	});

	publishPlayerResources(["draws"]);

	return draw;
};

export const closeExpiredOpenDraws = async (now = new Date()) => {
	const expiredDraws = await db
		.update(draws)
		.set({
			status: "closed",
			updatedAt: now,
		})
		.where(and(eq(draws.status, "open"), lte(draws.closeAt, now)))
		.returning({
			closeAt: draws.closeAt,
			id: draws.id,
			name: draws.name,
		});

	if (expiredDraws.length === 0) {
		return expiredDraws;
	}

	await Promise.all(
		expiredDraws.map((draw) =>
			writeAuditLog({
				action: "draw.auto_close",
				actorUserId: null,
				entityId: draw.id,
				entityType: "draw",
				metadata: {
					closeAt: draw.closeAt,
					closedAt: now,
					from: "open",
					name: draw.name,
					to: "closed",
				},
			}),
		),
	);

	publishPlayerResources(["draws"]);

	return expiredDraws;
};

export const listDraws = async (filters: {
	limit?: number;
	offset?: number;
	status?: "draft" | "open" | "closed" | "resulted" | "settled" | "cancelled";
} = {}) => {
	await ensureThaiStockDailyDrawSchedule();
	await closeExpiredOpenDraws();

	return db
		.select()
		.from(draws)
		.where(filters.status ? eq(draws.status, filters.status) : undefined)
		.orderBy(desc(draws.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};

export const closeDraw = async (drawId: string, meta: RequestMeta) => {
	const [existingDraw] = await db
		.select()
		.from(draws)
		.where(eq(draws.id, drawId))
		.limit(1);

	if (!existingDraw) {
		throw notFound("Draw not found");
	}

	if (!["open", "draft"].includes(existingDraw.status)) {
		throw conflict("Only draft or open draws can be closed");
	}

	const [draw] = await db
		.update(draws)
		.set({
			status: "closed",
			updatedAt: new Date(),
		})
		.where(eq(draws.id, drawId))
		.returning();

	await writeAuditLog({
		action: "draw.close",
		actorUserId: meta.actorUserId,
		entityId: drawId,
		entityType: "draw",
		ipAddress: meta.ipAddress,
		metadata: { from: existingDraw.status, to: "closed" },
		userAgent: meta.userAgent,
	});

	publishPlayerResources(["draws"]);

	return draw;
};

export const setDrawResult = async (
	drawId: string,
	result: string,
	meta: RequestMeta,
) => {
	const [existingDraw] = await db
		.select()
		.from(draws)
		.where(eq(draws.id, drawId))
		.limit(1);

	if (!existingDraw) {
		throw notFound("Draw not found");
	}

	if (!["closed", "resulted"].includes(existingDraw.status)) {
		throw conflict("Draw must be closed before setting a result");
	}

	const normalizedResult = validateDrawNumber(result, existingDraw.gameType);

	if (
		existingDraw.status === "resulted" &&
		existingDraw.result !== normalizedResult
	) {
		throw conflict("Draw result has already been set");
	}

	const [draw] = await db
		.update(draws)
		.set({
			result: normalizedResult,
			status: "resulted",
			updatedAt: new Date(),
		})
		.where(eq(draws.id, drawId))
		.returning();

	await writeAuditLog({
		action: "draw.result",
		actorUserId: meta.actorUserId,
		entityId: drawId,
		entityType: "draw",
		ipAddress: meta.ipAddress,
		metadata: { gameType: existingDraw.gameType, result: normalizedResult },
		userAgent: meta.userAgent,
	});

	publishPlayerResources(["draws"]);

	return draw;
};

export const autoSettleResultedDraws = async (meta: RequestMeta = {
	actorUserId: "system:auto",
}) => {
	// Check feature flag in settings table
	const [cfgRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, "auto_settle"))
		.limit(1);

	const cfg = getAutoSettleConfig(cfgRow?.value);

	if (!cfg.enabled) {
		await writeAuditLog({
			action: "draw.auto_settle_skipped",
			actorUserId: meta.actorUserId ?? null,
			entityId: "auto_settle",
			entityType: "settings",
			metadata: { reason: "disabled" },
		});

		return [] as Array<{ id: string; settled: boolean }>;
	}
	const toSettle = await db
		.select()
		.from(draws)
		.where(sql`${draws.status} = 'resulted' and ${draws.result} is not null and ${draws.settledAt} is null`);

	if (toSettle.length === 0) {
		return [] as Array<{ id: string; settled: boolean }>;
	}

	const results: Array<{ id: string; settled: boolean; detail?: unknown }> = [];

	for (const d of toSettle) {
		try {
			if (cfg.dryRun) {
				// In dry-run mode, do not perform settlement — just record intent
				await writeAuditLog({
					action: "draw.auto_settle_dry_run",
					actorUserId: meta.actorUserId ?? null,
					entityId: d.id,
					entityType: "draw",
					metadata: { result: d.result },
				});

				results.push({ id: d.id, settled: false, detail: "dry-run" });
				continue;
			}

			const res = await settleDraw(d.id, meta);
			results.push({ id: d.id, settled: !res.idempotent, detail: res });
		} catch (err) {
			await writeAuditLog({
				action: "draw.auto_settle_failed",
				actorUserId: meta.actorUserId ?? null,
				entityId: d.id,
				entityType: "draw",
				metadata: { error: err instanceof Error ? err.message : String(err) },
			});
			results.push({ id: d.id, settled: false, detail: err });
		}
	}

	publishPlayerResources(["draws", "bets", "ledger", "me"]);

	return results;
};
