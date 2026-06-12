import { eq } from "drizzle-orm";
import { describe, expect } from "bun:test";
import { integrationTest, loadIntegrationDb } from "../../test/integration-setup";

describe("auth integration", () => {
	integrationTest("creates a zero-balance wallet when a player signs up", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { auth } = await import("./auth");

		const result = await auth.api.signUpEmail({
			body: {
				email: "player-signup-wallet@example.test",
				name: "Player Signup Wallet",
				password: "password123",
			},
			headers: new Headers({
				origin: "http://localhost:3000",
			}),
		});

		const [wallet] = await db
			.select()
			.from(domainSchema.wallets)
			.where(eq(domainSchema.wallets.userId, result.user.id))
			.limit(1);

		expect(wallet?.balance).toBe(0);
	});
});
