import { describe, expect, test } from "bun:test";
import { createMemoryRateLimitStore } from "./rate-limit-store";

describe("createMemoryRateLimitStore", () => {
	test("increments requests inside one window", async () => {
		const store = createMemoryRateLimitStore();

		expect(
			await store.increment({ key: "auth:127.0.0.1", now: 1_000, windowMs: 60_000 }),
		).toEqual({ count: 1, resetAt: 61_000 });
		expect(
			await store.increment({ key: "auth:127.0.0.1", now: 2_000, windowMs: 60_000 }),
		).toEqual({ count: 2, resetAt: 61_000 });
	});

	test("starts a new window after reset", async () => {
		const store = createMemoryRateLimitStore();

		await store.increment({ key: "global:127.0.0.1", now: 1_000, windowMs: 1_000 });

		expect(
			await store.increment({ key: "global:127.0.0.1", now: 2_000, windowMs: 1_000 }),
		).toEqual({ count: 1, resetAt: 3_000 });
	});

	test("cleans expired buckets", async () => {
		const store = createMemoryRateLimitStore();

		await store.increment({ key: "player-write:127.0.0.1", now: 1_000, windowMs: 1_000 });
		await store.cleanupExpired?.(2_000);

		expect(
			await store.increment({
				key: "player-write:127.0.0.1",
				now: 2_100,
				windowMs: 1_000,
			}),
		).toEqual({ count: 1, resetAt: 3_100 });
	});
});
