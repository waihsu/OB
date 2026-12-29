import { and, desc, eq, gte, inArray, lt, notInArray, or, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { bets, draws } from "../../database/schema/domain";
import { badRequest } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { publishPlayerResources } from "../player/events";
import { writeAuditLog } from "../audit/service";
import { getMyanmarDateKey, isMyanmarWeekend } from "./calendar";

const THAI_STOCK_API_BASE = "https://api.thaistock2d.com";
const MYANMAR_UTC_OFFSET = "+06:30";
const thaiStockLiveCacheKey = new Request(
	"https://ob-api.hsuwai.workers.dev/.internal-cache/thai-stock-live",
);
const thaiStockLiveCacheTtlSeconds = 15;

type WorkerCache = {
	match: (request: Request) => Promise<Response | undefined>;
	put: (request: Request, response: Response) => Promise<void>;
};

type WorkerCacheStorage = {
	default?: WorkerCache;
};

type ThaiStockLivePayload = {
	holiday?: Partial<ThaiStockHoliday>;
	live?: Partial<ThaiStockLive["live"]>;
	result?: Array<Partial<ThaiStockResult>>;
};

export type ThaiStockHoliday = {
	date: string;
	name: string;
	status: string;
};

export type ThaiStockResult = {
	open_time: string;
	set: string;
	twod: string;
	value: string;
	stock_date: string;
};

export type ThaiStockLive = {
	holiday: ThaiStockHoliday;
	live: {
		set: string;
		time: string;
		date: string;
		twod: string;
		value: string;
	};
	result: ThaiStockResult[];
};

export type ThaiStockSyncResult = {
	created: number;
	draws: Array<typeof draws.$inferSelect>;
	resulted: number;
	skipped: number;
	updated: number;
};

type SyncMeta = {
	actorUserId?: string | null;
	ipAddress?: string | null;
	userAgent?: string | null;
};

let thaiStockLiveInFlight: Promise<ThaiStockLive> | undefined;

const getWorkerCache = () =>
	(globalThis as typeof globalThis & { caches?: WorkerCacheStorage }).caches
		?.default;

const defaultDrawSlots = [
	{
		// Myanmar operational cutoff: allow one hour for review before the
		// midday Thai Stock result is expected.
		closeTime: "11:00:00",
		label: "12:00 PM",
		legacyLabels: ["12:01 PM"],
		openTime: "00:00:00",
		resultTime: "12:01:00",
	},
	{
		// Myanmar operational cutoff: allow ninety minutes for review before
		// the afternoon Thai Stock result.
		closeTime: "15:00:00",
		label: "4:30 PM",
		legacyLabels: ["4:30 PM"],
		openTime: "00:00:00",
		resultTime: "16:30:00",
	},
] as const;

// Thai Stock sync must only ever update draws it generated itself. In
// particular, a manual 3D draw may intentionally share a close time with a
// Thai 2D slot; matching by time would rename/close the 3D draw while leaving
// its gameType as three_d.
export const isThaiStockGeneratedDraw = (
	draw: Pick<typeof draws.$inferSelect, "gameType" | "name">,
	dateKey: string,
	slot: (typeof defaultDrawSlots)[number],
) =>
	draw.gameType === "two_d" &&
	(draw.name === `2D ${slot.label}` ||
		slot.legacyLabels.some(
			(legacyLabel) => draw.name === `Thai 2D ${dateKey} ${legacyLabel}`,
		));

const isTwoDigitResult = (value: string | undefined): value is string =>
	typeof value === "string" && /^\d{2}$/.test(value);

const normalizeTime = (value: string) =>
	value.length === 5 ? `${value}:00` : value;

const parseMyanmarDateTime = (dateKey: string, time: string) =>
	new Date(`${dateKey}T${normalizeTime(time)}${MYANMAR_UTC_OFFSET}`);

type DrawStatus = (typeof draws.$inferSelect)["status"];
type ThaiStockDrawSyncState = {
	result: string | null;
	shouldSkip: boolean;
	status: DrawStatus;
};

export const getThaiStockDrawSyncState = ({
	closeAt,
	existingResult,
	existingStatus,
	hasResult,
	now,
	twod,
}: {
	closeAt: Date;
	existingResult: string | null;
	existingStatus: (typeof draws.$inferSelect)["status"];
	hasResult: boolean;
	now: Date;
	twod?: string;
}): ThaiStockDrawSyncState => {
	if (["cancelled", "settled"].includes(existingStatus)) {
		return {
			result: existingResult,
			shouldSkip: true,
			status: existingStatus,
		};
	}

	if (existingStatus === "resulted" && existingResult) {
		return {
			result: existingResult,
			shouldSkip: true,
			status: existingStatus,
		};
	}

	if (existingStatus === "result_pending_review" && existingResult) {
		return {
			result: existingResult,
			shouldSkip: true,
			status: existingStatus,
		};
	}

	return {
		result: hasResult ? (twod ?? null) : null,
		shouldSkip: false,
		status: hasResult
			? "result_pending_review"
			: closeAt <= now
				? "closed"
				: "open",
	};
};

const getLiveDateKey = (live: ThaiStockLive) => {
	if (/^\d{4}-\d{2}-\d{2}$/.test(live.live.date)) {
		return live.live.date;
	}

	const datePart = live.live.time.split(" ")[0] ?? "";

	return /^\d{4}-\d{2}-\d{2}$/.test(datePart)
		? datePart
		: null;
};

const weekendSkipResult = (
	cancelledDraws: Array<typeof draws.$inferSelect> = [],
) =>
	({
		created: 0,
		draws: cancelledDraws,
		resulted: 0,
		skipped: defaultDrawSlots.length,
		updated: cancelledDraws.length,
	}) satisfies ThaiStockSyncResult;

const toThaiStockLive = (payload: ThaiStockLivePayload): ThaiStockLive => ({
	holiday: {
		date: String(payload.holiday?.date ?? ""),
		name: String(payload.holiday?.name ?? ""),
		status: String(payload.holiday?.status ?? ""),
	},
	live: {
		set: String(payload.live?.set ?? "--"),
		time: String(payload.live?.time ?? ""),
		date: String((payload.live as any)?.date ?? ""),
		twod: String(payload.live?.twod ?? "--"),
		value: String(payload.live?.value ?? "--"),
	},
	result: (payload.result ?? [])
		.map((item) => ({
			open_time: String(item.open_time ?? ""),
			set: String(item.set ?? "--"),
			twod: String(item.twod ?? "--"),
			value: String(item.value ?? "--"),
			stock_date: String((item as any).stock_date ?? ""),
		}))
		.filter((item) =>
			defaultDrawSlots.some((slot) => slot.resultTime === normalizeTime(item.open_time)),
		),
});

// The upstream documentation does not define the numeric holiday status values.
// Treat a non-empty, non-NULL holiday name for the matching market date as the
// authoritative closure signal instead of guessing what a status code means.
export const isThaiStockHoliday = (live: ThaiStockLive, dateKey: string) =>
	live.holiday.date === dateKey &&
	live.holiday.name.trim() !== "" &&
	live.holiday.name.trim().toUpperCase() !== "NULL";

export const cancelWeekendThaiStockDraws = async (
	dateKey: string,
	meta: SyncMeta = {},
) => {
	const now = new Date();
	const dayStart = parseMyanmarDateTime(dateKey, "00:00:00");
	const nextDayStart = new Date(dayStart.getTime() + 24 * 60 * 60_000);
	const namePrefix = `Thai 2D ${dateKey}%`;
	const drawNames = defaultDrawSlots.map((slot) => `2D ${slot.label}`);
	const cancelledDraws = await db
		.update(draws)
		.set({
			result: null,
			status: "cancelled",
			updatedAt: now,
		})
		.where(
			and(
				eq(draws.gameType, "two_d"),
				or(sql`${draws.name} like ${namePrefix}`, inArray(draws.name, drawNames)),
				gte(draws.closeAt, dayStart),
				lt(draws.closeAt, nextDayStart),
				sql`${draws.status} not in ('cancelled', 'settled')`,
				sql`not exists (
					select 1 from ${bets}
					where ${bets.drawId} = ${draws.id}
				)`,
			),
		)
		.returning();

	if (cancelledDraws.length === 0) {
		return cancelledDraws;
	}

	await writeAuditLog({
		action: "draw.thai_stock_weekend_cancel",
		actorUserId: meta.actorUserId ?? null,
		entityId: dateKey,
		entityType: "draw",
		ipAddress: meta.ipAddress,
		metadata: {
			cancelled: cancelledDraws.map((draw) => ({
				id: draw.id,
				name: draw.name,
			})),
			date: dateKey,
		},
		userAgent: meta.userAgent,
	});

	publishPlayerResources(["draws"]);

	return cancelledDraws;
};

const cancelObsoleteGeneratedDraws = async ({
	dateKey,
	meta = {},
	keepDrawIds,
}: {
	dateKey: string;
	keepDrawIds: string[];
	meta?: SyncMeta;
}) => {
	const now = new Date();
	const dayStart = parseMyanmarDateTime(dateKey, "00:00:00");
	const nextDayStart = new Date(dayStart.getTime() + 24 * 60 * 60_000);
	const legacyNamePrefix = `Thai 2D ${dateKey}%`;
	const obsoleteDraws = await db
		.update(draws)
		.set({
			result: null,
			status: "cancelled",
			updatedAt: now,
		})
		.where(
			and(
				eq(draws.gameType, "two_d"),
				sql`${draws.name} like ${legacyNamePrefix}`,
				gte(draws.closeAt, dayStart),
				lt(draws.closeAt, nextDayStart),
				sql`${draws.status} not in ('cancelled', 'settled')`,
				keepDrawIds.length > 0 ? notInArray(draws.id, keepDrawIds) : undefined,
				sql`not exists (
					select 1 from ${bets}
					where ${bets.drawId} = ${draws.id}
				)`,
			),
		)
		.returning();

	if (obsoleteDraws.length === 0) {
		return obsoleteDraws;
	}

	await writeAuditLog({
		action: "draw.generated_schedule_cleanup",
		actorUserId: meta.actorUserId ?? null,
		entityId: dateKey,
		entityType: "draw",
		ipAddress: meta.ipAddress,
		metadata: {
			cancelled: obsoleteDraws.map((draw) => ({
				id: draw.id,
				name: draw.name,
			})),
			date: dateKey,
		},
		userAgent: meta.userAgent,
	});

	publishPlayerResources(["draws"]);

	return obsoleteDraws;
};

const fetchThaiStockLiveFromSource = async (): Promise<ThaiStockLive> => {
	const response = await fetch(`${THAI_STOCK_API_BASE}/live`, {
		headers: { accept: "application/json" },
	});

	if (!response.ok) {
		throw badRequest("2D live API is unavailable");
	}

	const payload = (await response.json()) as ThaiStockLivePayload;
	return toThaiStockLive(payload);
};

const readCachedThaiStockLive = async (cache: WorkerCache) => {
	try {
		const response = await cache.match(thaiStockLiveCacheKey);

		if (!response) {
			return null;
		}

		const expiresAt = Number(response.headers.get("x-ob-cache-expires-at"));

		if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
			return null;
		}

		return (await response.json()) as ThaiStockLive;
	} catch {
		return null;
	}
};

const cacheThaiStockLive = async (cache: WorkerCache, live: ThaiStockLive) => {
	try {
		await cache.put(
			thaiStockLiveCacheKey,
			new Response(JSON.stringify(live), {
				headers: {
					"cache-control": `max-age=${thaiStockLiveCacheTtlSeconds}`,
					"content-type": "application/json",
					"x-ob-cache-expires-at": String(
						Date.now() + thaiStockLiveCacheTtlSeconds * 1_000,
					),
				},
			}),
		);
	} catch {
		// Caching must not make the live source unavailable.
	}
};

export const fetchThaiStockLive = async (): Promise<ThaiStockLive> => {
	const cache = getWorkerCache();

	if (cache) {
		const cached = await readCachedThaiStockLive(cache);

		if (cached) {
			return cached;
		}
	}

	thaiStockLiveInFlight ??= fetchThaiStockLiveFromSource().then(async (live) => {
		if (cache) {
			await cacheThaiStockLive(cache, live);
		}

		return live;
	});

	try {
		return await thaiStockLiveInFlight;
	} finally {
		thaiStockLiveInFlight = undefined;
	}
};

const upsertThaiStockDrawSchedule = async ({
	dateKey,
	live,
	meta = {},
}: {
	dateKey: string;
	live?: ThaiStockLive | null;
	meta?: SyncMeta;
}) => {
	const liveDateKey = live ? getLiveDateKey(live) : null;
	const canApplyLiveResults = liveDateKey === dateKey;
	const now = new Date();
	const dayStart = parseMyanmarDateTime(dateKey, "00:00:00");
	const nextDayStart = new Date(dayStart.getTime() + 24 * 60 * 60_000);
	const resultByTime = new Map(
		(canApplyLiveResults ? live?.result ?? [] : [])
			.filter((item) => item.open_time)
			.map((item) => [normalizeTime(item.open_time), item]),
	);
	const slots = defaultDrawSlots.map((slot) => ({
		...slot,
		result: resultByTime.get(slot.resultTime),
	}));
	const existingDraws = await db
		.select()
		.from(draws)
		.where(and(gte(draws.closeAt, dayStart), lt(draws.closeAt, nextDayStart)))
		.orderBy(desc(draws.closeAt));
	const syncedDraws: Array<typeof draws.$inferSelect> = [];
	let created = 0;
	let resulted = 0;
	let skipped = 0;
	let updated = 0;

	for (const slot of slots) {
		const name = `2D ${slot.label}`;
		const openAt = parseMyanmarDateTime(dateKey, slot.openTime);
		const closeAt = parseMyanmarDateTime(dateKey, slot.closeTime);
		const twod = slot.result?.twod;
		const hasResult = isTwoDigitResult(twod) &&
    slot.result?.stock_date === dateKey &&
    closeAt <= now;

		const insertState = getThaiStockDrawSyncState({
			closeAt,
			existingResult: null,
			existingStatus: "draft",
			hasResult,
			now,
			twod,
		});
		const existing = existingDraws.find((draw) =>
			isThaiStockGeneratedDraw(draw, dateKey, slot),
		);

		if (!existing) {
			const [draw] = await db
				.insert(draws)
				.values({
					closeAt,
					createdByUserId: meta.actorUserId ?? null,
					gameType: "two_d",
					id: createId(),
					name,
					openAt,
					result: insertState.result,
					resultProposedAt: hasResult ? now : null,
					status: insertState.status,
				})
				.returning();

			if (draw) {
				created += 1;
				if (hasResult) {
					resulted += 1;
				}
				syncedDraws.push(draw);
			}

			continue;
		}

		const nextState = getThaiStockDrawSyncState({
			closeAt,
			existingResult: existing.result,
			existingStatus: existing.status,
			hasResult,
			now,
			twod,
		});
		if (nextState.shouldSkip) {
			skipped += 1;
			syncedDraws.push(existing);
			continue;
		}

		const hasChanges =
			existing.name !== name ||
			existing.openAt.getTime() !== openAt.getTime() ||
			existing.closeAt.getTime() !== closeAt.getTime() ||
			existing.result !== nextState.result ||
			existing.status !== nextState.status;

		if (!hasChanges) {
			skipped += 1;
			syncedDraws.push(existing);
			continue;
		}
		const [draw] = await db
			.update(draws)
			.set({
				closeAt,
				name,
				openAt,
				result: nextState.result,
				resultConfirmedAt: null,
				resultConfirmedByUserId: null,
				resultProposedAt: hasResult ? now : null,
				resultProposedByUserId: null,
				status: nextState.status,
				updatedAt: now,
			})
			.where(eq(draws.id, existing.id))
			.returning();

		if (draw) {
			updated += 1;
			if (hasResult && existing.result !== twod) {
				resulted += 1;
			}
			syncedDraws.push(draw);
		}
	}

	const obsoleteDraws = await cancelObsoleteGeneratedDraws({
		dateKey,
		keepDrawIds: syncedDraws.map((draw) => draw.id),
		meta,
	});
	updated += obsoleteDraws.length;

	if (created > 0 || updated > 0) {
		await writeAuditLog({
			action: "draw.thai_stock_sync",
			actorUserId: meta.actorUserId ?? null,
			entityId: dateKey,
			entityType: "draw",
			ipAddress: meta.ipAddress,
			metadata: {
				created,
				date: dateKey,
				live: live?.live ?? null,
				liveDate: liveDateKey,
				resulted,
				skipped,
				updated,
			},
			userAgent: meta.userAgent,
		});

		publishPlayerResources(["draws"]);
	}

	return {
		created,
		draws: syncedDraws,
		resulted,
		skipped,
		updated,
	} satisfies ThaiStockSyncResult;
};

export const ensureThaiStockDailyDrawSchedule = async () => {
	if (isMyanmarWeekend()) {
		return weekendSkipResult(await cancelWeekendThaiStockDraws(getMyanmarDateKey()));
	}

	return upsertThaiStockDrawSchedule({
		dateKey: getMyanmarDateKey(),
		live: null,
	});
};

export const syncThaiStockDraws = async (meta: SyncMeta = {}) => {
	if (isMyanmarWeekend()) {
		return weekendSkipResult(
			await cancelWeekendThaiStockDraws(getMyanmarDateKey(), meta),
		);
	}

	let live: ThaiStockLive | null = null;
	let liveError: string | null = null;

	try {
		live = await fetchThaiStockLive();
	} catch (error) {
		liveError = error instanceof Error ? error.message : "2D live API failed";
	}

	if (live && isThaiStockHoliday(live, getMyanmarDateKey())) {
		return weekendSkipResult(
			await cancelWeekendThaiStockDraws(getMyanmarDateKey(), meta),
		);
	}

	const result = await upsertThaiStockDrawSchedule({
		dateKey: getMyanmarDateKey(),
		live,
		meta,
	});

	if (liveError && result.created + result.updated > 0) {
		await writeAuditLog({
			action: "draw.thai_stock_sync_live_error",
			actorUserId: meta.actorUserId ?? null,
			entityId: getMyanmarDateKey(),
			entityType: "draw",
			ipAddress: meta.ipAddress,
			metadata: { liveError },
			userAgent: meta.userAgent,
		});
	}

	return result;
};
