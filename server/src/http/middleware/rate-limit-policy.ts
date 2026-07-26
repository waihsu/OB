import { env } from "../../config/env";

export type RateLimitIdentity = {
	ipAddress: string;
	sessionFingerprint?: string | null;
};

export type RateLimitPolicy = {
	identity: "ip" | "session-or-ip";
	limit: number;
	name: string;
	windowMs: number;
};

const isWriteMethod = (method: string) => method !== "GET" && method !== "HEAD";

export const getRateLimitPolicy = (
	method: string,
	pathname: string,
): null | RateLimitPolicy => {
	if (method === "OPTIONS") {
		return null;
	}

	// Most reads are authenticated and do not need a local bucket. Guest market
	// data is intentionally public, so it must be protected from automated
	// polling even though it is a GET request.
	if ((method === "GET" || method === "HEAD") && pathname === "/public/market") {
		return {
			identity: "ip",
			limit: env.RATE_LIMIT_GLOBAL_MAX,
			name: "public-market-read",
			windowMs: env.RATE_LIMIT_WINDOW_MS,
		};
	}

	if (method === "GET" || method === "HEAD") {
		return null;
	}

	if (
		pathname.startsWith("/api/uploadthing") ||
		pathname === "/player/wallet-proof"
	) {
		return {
			identity: "session-or-ip",
			limit: env.RATE_LIMIT_UPLOAD_MAX,
			name: "upload",
			windowMs: env.RATE_LIMIT_WINDOW_MS,
		};
	}

	if (pathname.includes("/auth/")) {
		return {
			identity: "ip",
			limit: env.RATE_LIMIT_AUTH_MAX,
			name: "auth",
			windowMs: env.RATE_LIMIT_WINDOW_MS,
		};
	}

	if (
		method === "POST" &&
		(pathname === "/player/bets" || pathname === "/player/bets/batch")
	) {
		return {
			identity: "session-or-ip",
			limit: env.RATE_LIMIT_PLAYER_BET_MAX,
			name: "player-bet-write",
			windowMs: env.RATE_LIMIT_WINDOW_MS,
		};
	}

	if (isWriteMethod(method) && pathname.startsWith("/admin/")) {
		return {
			identity: "session-or-ip",
			limit: env.RATE_LIMIT_ADMIN_WRITE_MAX,
			name: "admin-write",
			windowMs: env.RATE_LIMIT_WINDOW_MS,
		};
	}

	if (isWriteMethod(method) && pathname.startsWith("/player/")) {
		return {
			identity: "session-or-ip",
			limit: env.RATE_LIMIT_PLAYER_WRITE_MAX,
			name: "player-write",
			windowMs: env.RATE_LIMIT_WINDOW_MS,
		};
	}

	return {
		identity: "ip",
		limit: env.RATE_LIMIT_GLOBAL_MAX,
		name: "global",
		windowMs: env.RATE_LIMIT_WINDOW_MS,
	};
};

export const getRateLimitKey = (
	policy: RateLimitPolicy,
	identity: RateLimitIdentity,
) => {
	const subject =
		policy.identity === "session-or-ip" && identity.sessionFingerprint
			? `session:${identity.sessionFingerprint}`
			: `ip:${identity.ipAddress}`;

	return `${policy.name}:${subject}`;
};
