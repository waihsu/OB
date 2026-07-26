import { describe, expect, test } from "bun:test";
import { getRateLimitKey, getRateLimitPolicy } from "./rate-limit-policy";

describe("getRateLimitPolicy", () => {
	test("skips preflight requests", () => {
		expect(getRateLimitPolicy("OPTIONS", "/player/bets")).toBeNull();
	});

	test("uses strict auth buckets by IP", () => {
		expect(getRateLimitPolicy("POST", "/api/player/auth/sign-in/email")).toMatchObject({
			identity: "ip",
			name: "auth",
		});
	});

	test("uses the dedicated player bet write bucket", () => {
		expect(getRateLimitPolicy("POST", "/player/bets/batch")).toMatchObject({
			identity: "session-or-ip",
			name: "player-bet-write",
		});
	});

	test("uses session-aware buckets for admin writes", () => {
		expect(getRateLimitPolicy("PUT", "/admin/payment-accounts")).toMatchObject({
			identity: "session-or-ip",
			name: "admin-write",
		});
	});

	test("skips read requests", () => {
		expect(getRateLimitPolicy("GET", "/player/dashboard")).toBeNull();
		expect(getRateLimitPolicy("HEAD", "/health")).toBeNull();
	});

	test("rate limits the public guest market read", () => {
		expect(getRateLimitPolicy("GET", "/public/market")).toMatchObject({
			identity: "ip",
			name: "public-market-read",
		});
	});
});

describe("getRateLimitKey", () => {
	test("prefers session fingerprints for session-aware policies", () => {
		const key = getRateLimitKey(
			{
				identity: "session-or-ip",
				limit: 10,
				name: "player-write",
				windowMs: 60_000,
			},
			{ ipAddress: "127.0.0.1", sessionFingerprint: "abc123" },
		);

		expect(key).toBe("player-write:session:abc123");
	});

	test("falls back to IP when no session fingerprint exists", () => {
		const key = getRateLimitKey(
			{
				identity: "session-or-ip",
				limit: 10,
				name: "player-write",
				windowMs: 60_000,
			},
			{ ipAddress: "127.0.0.1" },
		);

		expect(key).toBe("player-write:ip:127.0.0.1");
	});
});
