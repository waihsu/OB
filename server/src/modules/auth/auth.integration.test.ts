import { eq } from "drizzle-orm";
import { describe, expect } from "bun:test";
import { integrationTest, loadIntegrationDb } from "../../test/integration-setup";

describe("auth integration", () => {
	integrationTest("starts player Google OAuth without creating a local session", async () => {
		const { playerAuth } = await import("./auth");

		const result = await playerAuth.api.signInSocial({
			body: {
				callbackURL: "http://localhost:5173/",
				disableRedirect: true,
				provider: "google",
			},
			headers: new Headers({
				origin: "http://localhost:5173",
			}),
		});
		const authorizationUrl = new URL(result.url ?? "");

		expect(result.redirect).toBe(false);
		expect(authorizationUrl.host).toBe("accounts.google.com");
		expect(authorizationUrl.pathname).toBe("/o/oauth2/v2/auth");
		expect(authorizationUrl.searchParams.get("scope")).toContain("openid");
		expect(authorizationUrl.searchParams.get("redirect_uri")).toBe(
			"http://localhost:3000/api/player/auth/callback/google",
		);
	});

	integrationTest("does not enable Google OAuth for console admins", async () => {
		const { consoleAuth } = await import("./auth");

		let caughtError: unknown;
		const originalConsoleError = console.error;

		try {
			console.error = () => undefined;
			await consoleAuth.api.signInSocial({
				body: {
					callbackURL: "http://localhost:5174/",
					disableRedirect: true,
					provider: "google",
				},
				headers: new Headers({
					origin: "http://localhost:5174",
				}),
			});
		} catch (error) {
			caughtError = error;
		} finally {
			console.error = originalConsoleError;
		}

		expect(caughtError).toBeInstanceOf(Error);
		expect((caughtError as Error).message).toContain("Provider not found");
	});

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

	integrationTest("enforces the console session cap when a new session is created", async () => {
		const { authSchema, db } = await loadIntegrationDb();
		const { consoleAuth } = await import("./auth");
		const email = "console-session-cap@example.test";
		const headers = new Headers({ origin: "http://localhost:3000" });
		const signup = await consoleAuth.api.signUpEmail({
			body: {
				email,
				name: "Console Session Cap",
				password: "password123",
			},
			headers,
		});

		for (let index = 0; index < 5; index += 1) {
			await consoleAuth.api.signInEmail({
				body: { email, password: "password123" },
				headers,
			});
		}

		const sessions = await db
			.select({ id: authSchema.session.id })
			.from(authSchema.session)
			.where(eq(authSchema.session.userId, signup.user.id));

		expect(sessions).toHaveLength(5);
	});

	integrationTest("requires player signup legal confirmations", async () => {
		const { createApp } = await import("../../app");
		const app = createApp();
		const response = await app.request("/api/player/auth/sign-up/email", {
			body: JSON.stringify({
				callbackURL: "http://localhost:5173/verify-email",
				email: "missing-confirmations@example.test",
				name: "Missing Confirmations",
				password: "password123",
			}),
			headers: {
				"content-type": "application/json",
				origin: "http://localhost:5173",
			},
			method: "POST",
		});
		const payload = (await response.json()) as {
			code?: string;
			message?: string;
		};

		expect(response.status).toBe(400);
		expect(payload.code).toBe("INVALID_SIGNUP_PAYLOAD");
		expect(payload.message).toContain("age requirement");
	});
});
