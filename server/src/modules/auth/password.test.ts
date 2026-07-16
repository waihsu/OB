import { expect, test } from "bun:test";
import { hashPassword, verifyPassword } from "./password";

test("stores new passwords with PBKDF2-SHA256 and verifies them", async () => {
	const hash = await hashPassword("correct horse battery staple");
	expect(hash.startsWith("pbkdf2-sha256$v2$600000$")).toBe(true);
	expect(await verifyPassword({ hash, password: "correct horse battery staple" })).toBe(true);
	expect(await verifyPassword({ hash, password: "incorrect" })).toBe(false);
});

test("rejects malformed password hashes", async () => {
	expect(await verifyPassword({ hash: "pbkdf2-sha256$v2$1$invalid$invalid", password: "x" })).toBe(false);
});
