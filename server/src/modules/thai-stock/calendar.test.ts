import { describe, expect, test } from "bun:test";
import { getMyanmarDateKey, isMyanmarWeekend } from "./calendar";
import { getThaiStockDrawSyncState, isThaiStockGeneratedDraw } from "./service";

describe("thai stock Myanmar calendar", () => {
	test("uses Asia/Yangon date when building date keys", () => {
		expect(getMyanmarDateKey(new Date("2026-06-12T18:00:00.000Z"))).toBe(
			"2026-06-13",
		);
	});

	test("treats Saturday and Sunday in Myanmar as weekends", () => {
		expect(isMyanmarWeekend(new Date("2026-06-13T03:30:00.000Z"))).toBe(true);
		expect(isMyanmarWeekend(new Date("2026-06-14T03:30:00.000Z"))).toBe(true);
		expect(isMyanmarWeekend(new Date("2026-06-15T03:30:00.000Z"))).toBe(false);
	});

	test("keeps an already resulted draw immutable when live results are absent", () => {
		const state = getThaiStockDrawSyncState({
			closeAt: new Date("2026-06-15T04:00:00.000Z"),
			existingResult: "42",
			existingStatus: "resulted",
			hasResult: false,
			now: new Date("2026-06-15T05:00:00.000Z"),
		});

		expect(state).toEqual({
			result: "42",
			shouldSkip: true,
			status: "resulted",
		});
	});

	test("clears stale result values from unresolved draws", () => {
		const state = getThaiStockDrawSyncState({
			closeAt: new Date("2026-06-15T04:00:00.000Z"),
			existingResult: "42",
			existingStatus: "closed",
			hasResult: false,
			now: new Date("2026-06-15T05:00:00.000Z"),
		});

		expect(state).toEqual({
			result: null,
			shouldSkip: false,
			status: "closed",
		});
	});

	test("sends an official two digit result to review before settlement", () => {
		const state = getThaiStockDrawSyncState({
			closeAt: new Date("2026-06-15T04:00:00.000Z"),
			existingResult: null,
			existingStatus: "closed",
			hasResult: true,
			now: new Date("2026-06-15T05:00:00.000Z"),
			twod: "24",
		});

		expect(state).toEqual({
			result: "24",
			shouldSkip: false,
			status: "result_pending_review",
		});
	});

	test("never treats a manual 3D draw as a generated Thai 2D slot", () => {
		const slot = {
			closeTime: "11:00:00",
			label: "12:00 PM",
			legacyLabels: ["12:01 PM"],
			openTime: "00:00:00",
			resultTime: "12:01:00",
		} as const;

		expect(
			isThaiStockGeneratedDraw(
				{ gameType: "three_d", name: "2D 12:00 PM" },
				"2026-07-16",
				slot,
			),
		).toBe(false);
		expect(
			isThaiStockGeneratedDraw(
				{ gameType: "two_d", name: "2D 12:00 PM" },
				"2026-07-16",
				slot,
			),
		).toBe(true);
	});
});
