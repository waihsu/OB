import type { MiddlewareHandler } from "hono";
import { env } from "../../config/env";
import { tooManyRequests } from "../../lib/errors";
import {
	createMemoryRateLimitStore,
	type RateLimitStore,
} from "./rate-limit-store";

const cleanupEveryMs = 60_000;
let lastCleanupAt = 0;
const memoryStore = createMemoryRateLimitStore();
let databaseStorePromise: Promise<RateLimitStore> | undefined;

const getClientIp = (headers: Headers) => {
	const forwarded = headers.get("cf-connecting-ip") ?? headers.get("x-forwarded-for");
	return forwarded?.split(",")[0]?.trim() || "unknown";
};

const getPolicy = (method: string, pathname: string) => {
	if (method === "OPTIONS") {
		return null;
	}

	if (
		pathname.startsWith("/api/uploadthing") ||
		pathname === "/player/wallet-proof"
	) {
		return { limit: env.RATE_LIMIT_UPLOAD_MAX, name: "upload" };
	}

	if (pathname.includes("/auth/")) {
		return { limit: env.RATE_LIMIT_AUTH_MAX, name: "auth" };
	}

	if (method !== "GET" && method !== "HEAD" && pathname.startsWith("/admin/")) {
		return { limit: env.RATE_LIMIT_ADMIN_WRITE_MAX, name: "admin-write" };
	}

	if (method !== "GET" && method !== "HEAD" && pathname.startsWith("/player/")) {
		return { limit: env.RATE_LIMIT_PLAYER_WRITE_MAX, name: "player-write" };
	}

	return { limit: env.RATE_LIMIT_GLOBAL_MAX, name: "global" };
};

const cleanupExpiredBuckets = (now: number) => {
	if (now - lastCleanupAt < cleanupEveryMs) {
		return;
	}

	lastCleanupAt = now;

	return getRateLimitStore().then((store) => store.cleanupExpired?.(now));
};

const getRateLimitStore = async () => {
	if (env.RATE_LIMIT_STORE === "memory") {
		return memoryStore;
	}

	databaseStorePromise ??= import("./database-rate-limit-store").then(
		(module) => module.createDatabaseRateLimitStore(),
	);
	return databaseStorePromise;
};

export const rateLimitMiddleware: MiddlewareHandler = async (c, next) => {
	if (!env.RATE_LIMIT_ENABLED) {
		await next();
		return;
	}

	const url = new URL(c.req.url);
	const policy = getPolicy(c.req.method, url.pathname);

	if (!policy) {
		await next();
		return;
	}

	const now = Date.now();
	const key = `${policy.name}:${getClientIp(c.req.raw.headers)}`;

	await cleanupExpiredBuckets(now);
	const store = await getRateLimitStore();
	const current = await store.increment({
		key,
		now,
		windowMs: env.RATE_LIMIT_WINDOW_MS,
	});

	if (current.count > policy.limit) {
		c.header("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
		throw tooManyRequests("Too many requests. Please wait and try again.");
	}

	await next();
};
