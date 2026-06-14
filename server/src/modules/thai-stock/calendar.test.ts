import { describe, expect, test } from "bun:test";
import { getMyanmarDateKey, isMyanmarWeekend } from "./calendar";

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
});
