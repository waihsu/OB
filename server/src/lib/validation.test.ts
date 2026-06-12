import { describe, expect, test } from "bun:test";
import { paginationQuerySchema, twoDigitNumberSchema } from "./validation";

describe("twoDigitNumberSchema", () => {
	test("accepts numbers from 00 to 99 as fixed two-digit strings", () => {
		expect(twoDigitNumberSchema.parse("00")).toBe("00");
		expect(twoDigitNumberSchema.parse("99")).toBe("99");
	});

	test("rejects non-2D values", () => {
		expect(() => twoDigitNumberSchema.parse("1")).toThrow();
		expect(() => twoDigitNumberSchema.parse("100")).toThrow();
		expect(() => twoDigitNumberSchema.parse("aa")).toThrow();
	});
});

describe("paginationQuerySchema", () => {
	test("coerces query string limit and offset", () => {
		expect(
			paginationQuerySchema.parse({
				limit: "25",
				offset: "50",
			}),
		).toEqual({
			limit: 25,
			offset: 50,
		});
	});

	test("rejects unsafe pagination values", () => {
		expect(() => paginationQuerySchema.parse({ limit: "0" })).toThrow();
		expect(() => paginationQuerySchema.parse({ limit: "101" })).toThrow();
		expect(() => paginationQuerySchema.parse({ offset: "-1" })).toThrow();
	});
});
