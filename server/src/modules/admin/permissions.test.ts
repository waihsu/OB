import { describe, expect, test } from "bun:test";
import { hasPermission, rolePermissions } from "./permissions";

describe("admin role permissions", () => {
	test("keeps viewer read-only for operational screens", () => {
		expect(hasPermission("viewer", "draw.read")).toBe(true);
		expect(hasPermission("viewer", "draw.write")).toBe(false);
		expect(hasPermission("viewer", "wallet.write")).toBe(false);
	});

	test("allows operators to run daily operations without admin settings access", () => {
		expect(hasPermission("operator", "draw.write")).toBe(true);
		expect(hasPermission("operator", "wallet.write")).toBe(true);
		expect(hasPermission("operator", "profile.write")).toBe(false);
		expect(hasPermission("operator", "paymentAccount.write")).toBe(false);
	});

	test("keeps admin as the superset role", () => {
		for (const permission of rolePermissions.operator) {
			expect(hasPermission("admin", permission)).toBe(true);
		}

		expect(hasPermission("admin", "profile.write")).toBe(true);
		expect(hasPermission("admin", "betLimit.write")).toBe(true);
	});
});
