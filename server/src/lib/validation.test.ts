import { describe, expect, test } from "bun:test";
import {
	drawNumberSchema,
	paginationQuerySchema,
	threeDigitNumberSchema,
	twoDigitNumberSchema,
} from "./validation";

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

describe("threeDigitNumberSchema", () => {
	test("accepts numbers from 000 to 999 as fixed three-digit strings", () => {
		expect(threeDigitNumberSchema.parse("000")).toBe("000");
		expect(threeDigitNumberSchema.parse("999")).toBe("999");
	});

	test("rejects non-3D values", () => {
		expect(() => threeDigitNumberSchema.parse("00")).toThrow();
		expect(() => threeDigitNumberSchema.parse("1000")).toThrow();
		expect(() => threeDigitNumberSchema.parse("aa")).toThrow();
	});
});

describe("drawNumberSchema", () => {
	test("accepts 2D and 3D number strings", () => {
		expect(drawNumberSchema.parse("42")).toBe("42");
		expect(drawNumberSchema.parse("042")).toBe("042");
	});

	test("rejects unsafe number strings", () => {
		expect(() => drawNumberSchema.parse("4")).toThrow();
		expect(() => drawNumberSchema.parse("1000")).toThrow();
		expect(() => drawNumberSchema.parse("4a")).toThrow();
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
