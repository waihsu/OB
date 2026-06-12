import { describe, expect, test } from "bun:test";
import { roleRank } from "./types";

describe("roleRank", () => {
	test("keeps admin above operator above viewer", () => {
		expect(roleRank.admin).toBeGreaterThan(roleRank.operator);
		expect(roleRank.operator).toBeGreaterThan(roleRank.viewer);
	});
});
