import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { draws } from "../../database/schema/domain";
import { settings } from "../../database/schema/domain";
import { badRequest, conflict, notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { threeDigitNumberSchema, twoDigitNumberSchema } from "../../lib/validation";
import { publishPlayerResources } from "../player/events";
import { writeAuditLog } from "../audit/service";
import { settleDraw } from "../settlement/service";

type RequestMeta = {
	actorUserId: string | null;
	ipAddress?: string | null;
	userAgent?: string | null;
};

type DrawGameType = (typeof draws.$inferSelect)["gameType"];

const getMyanmarDateKey = (date: Date) => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		day: "2-digit",
		month: "2-digit",
		timeZone: "Asia/Yangon",
		year: "numeric",
	}).formatToParts(date).reduce<Record<string, string>>((result, part) => {
		if (part.type !== "literal") result[part.type] = part.value;
		return result;
	}, {});

	return `${parts.year}-${parts.month}-${parts.day}`;
};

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
	enabled: false,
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

	const slotName = input.name.trim().toLowerCase();
	const officialCutoff = input.gameType !== "three_d"
		? slotName === "2d 12:00 pm"
			? { hour: "11:00", message: "The 2D 12:00 PM result slot must close at 11:00 AM Myanmar time on the same date." }
			: slotName === "2d 4:30 pm"
				? { hour: "15:00", message: "The 2D 4:30 PM result slot must close at 3:00 PM Myanmar time on the same date." }
				: null
		: null;

	if (officialCutoff) {
		const dateKey = getMyanmarDateKey(input.closeAt);
		const expectedCloseAt = new Date(`${dateKey}T${officialCutoff.hour}:00+06:30`);
		if (input.closeAt.getTime() !== expectedCloseAt.getTime()) {
			throw badRequest(officialCutoff.message);
		}
		if ((input.status ?? "open") === "open" && input.closeAt <= new Date()) {
			throw badRequest("An open draw must have a future cutoff time. Use draft for past draws.");
		}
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

	const now = new Date();
	if (existingDraw.closeAt > now) {
		throw conflict("Draw cannot be closed before its scheduled close time");
	}

	const [draw] = await db.transaction(async (tx) => {
		const [closed] = await tx
			.update(draws)
			.set({ status: "closed", updatedAt: now })
			.where(
				and(
					eq(draws.id, drawId),
					inArray(draws.status, ["open", "draft"]),
					lte(draws.closeAt, now),
				),
			)
			.returning();
		if (!closed) throw conflict("Draw changed before it could be closed");

		await writeAuditLog({
			action: "draw.close",
			actorUserId: meta.actorUserId,
			entityId: drawId,
			entityType: "draw",
			ipAddress: meta.ipAddress,
			metadata: { from: existingDraw.status, to: "closed" },
			userAgent: meta.userAgent,
		}, tx);
		return [closed] as const;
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

	if (existingDraw.status !== "closed") {
		throw conflict("Draw must be closed before setting a result");
	}

	const normalizedResult = validateDrawNumber(result, existingDraw.gameType);

	const now = new Date();
	const [draw] = await db.transaction(async (tx) => {
		const [proposed] = await tx
			.update(draws)
			.set({
				result: normalizedResult,
				resultConfirmedAt: null,
				resultConfirmedByUserId: null,
				resultProposedAt: now,
				resultProposedByUserId: meta.actorUserId,
				status: "result_pending_review",
				updatedAt: now,
			})
			.where(and(eq(draws.id, drawId), eq(draws.status, "closed")))
			.returning();
		if (!proposed) {
			throw conflict("Draw changed before its result could be proposed");
		}

		await writeAuditLog({
			action: "draw.result_proposed",
			actorUserId: meta.actorUserId,
			entityId: drawId,
			entityType: "draw",
			ipAddress: meta.ipAddress,
			metadata: { gameType: existingDraw.gameType, result: normalizedResult },
			userAgent: meta.userAgent,
		}, tx);
		return [proposed] as const;
	});

	publishPlayerResources(["draws"]);

	return draw;
};

export const confirmDrawResult = async (drawId: string, meta: RequestMeta) => {
	const [existingDraw] = await db
		.select()
		.from(draws)
		.where(eq(draws.id, drawId))
		.limit(1);

	if (!existingDraw) {
		throw notFound("Draw not found");
	}

	if (existingDraw.status !== "result_pending_review" || !existingDraw.result) {
		throw conflict("Draw result is not awaiting review");
	}

	if (
		existingDraw.resultProposedByUserId &&
		existingDraw.resultProposedByUserId === meta.actorUserId
	) {
		throw conflict("A different operator must confirm this draw result");
	}

	const now = new Date();
	const [draw] = await db.transaction(async (tx) => {
		const [confirmed] = await tx
			.update(draws)
			.set({
				resultConfirmedAt: now,
				resultConfirmedByUserId: meta.actorUserId,
				status: "resulted",
				updatedAt: now,
			})
			.where(
				and(
					eq(draws.id, drawId),
					eq(draws.status, "result_pending_review"),
				),
			)
			.returning();
		if (!confirmed) {
			throw conflict("Draw result changed before it could be confirmed");
		}

		await writeAuditLog({
			action: "draw.result_confirmed",
			actorUserId: meta.actorUserId,
			entityId: drawId,
			entityType: "draw",
			ipAddress: meta.ipAddress,
			metadata: { result: existingDraw.result },
			userAgent: meta.userAgent,
		}, tx);
		return [confirmed] as const;
	});

	publishPlayerResources(["draws"]);

	return draw;
};

export const autoSettleResultedDraws = async (meta: RequestMeta = {
	actorUserId: null,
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
