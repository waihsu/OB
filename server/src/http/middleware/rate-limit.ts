import type { MiddlewareHandler } from "hono";
import { tooManyRequests } from "../../lib/errors";
import {
	createMemoryRateLimitStore,
	type RateLimitStore,
} from "./rate-limit-store";
import { env } from "../../config/env";
import {
	getRateLimitKey,
	getRateLimitPolicy,
} from "./rate-limit-policy";

const cleanupEveryMs = 60_000;
let lastCleanupAt = 0;
const memoryStore = createMemoryRateLimitStore();
let databaseStorePromise: Promise<RateLimitStore> | undefined;

const getClientIp = (headers: Headers) => {
	const forwarded = headers.get("cf-connecting-ip") ?? headers.get("x-forwarded-for");
	return forwarded?.split(",")[0]?.trim() || "unknown";
};

const splitCookies = (cookieHeader: string | null) => {
	if (!cookieHeader) {
		return new Map<string, string>();
	}

	return new Map(
		cookieHeader
			.split(";")
			.map((cookie) => cookie.trim())
			.filter(Boolean)
			.map((cookie) => {
				const separatorIndex = cookie.indexOf("=");

				if (separatorIndex === -1) {
					return [cookie, ""] as const;
				}

				return [
					cookie.slice(0, separatorIndex),
					decodeURIComponent(cookie.slice(separatorIndex + 1)),
				] as const;
			}),
	);
};

const getSessionTokenFingerprint = async (headers: Headers) => {
	const cookies = splitCookies(headers.get("cookie"));
	const tokenValue = [
		"__Secure-ob-console.session_token",
		"ob-console.session_token",
		"__Secure-ob-player.session_token",
		"ob-player.session_token",
	]
		.map((name) => cookies.get(name))
		.find((value): value is string => Boolean(value));
	const token = tokenValue?.split(".")[0]?.trim();

	if (!token) {
		return null;
	}

	const encoded = new TextEncoder().encode(token);
	const digest = await crypto.subtle.digest("SHA-256", encoded);

	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("")
		.slice(0, 32);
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
	const policy = getRateLimitPolicy(c.req.method, url.pathname);

	if (!policy) {
		await next();
		return;
	}

	const now = Date.now();
	const key = getRateLimitKey(policy, {
		ipAddress: getClientIp(c.req.raw.headers),
		sessionFingerprint: await getSessionTokenFingerprint(c.req.raw.headers),
	});

	await cleanupExpiredBuckets(now);
	const store = await getRateLimitStore();
	const current = await store.increment({
		key,
		now,
		windowMs: policy.windowMs,
	});

	if (current.count > policy.limit) {
		c.header("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
		throw tooManyRequests("Too many requests. Please wait and try again.");
	}

	await next();
};
