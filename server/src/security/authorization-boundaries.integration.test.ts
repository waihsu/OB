import { expect } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../app";
import { walletRequests } from "../database/schema/domain";
import { hashPassword } from "../modules/auth/password";
import {
	createTestUser,
	integrationTest,
	loadIntegrationDb,
} from "../test/integration-setup";

const signIn = async ({
	app,
	email,
	scope,
	userId,
}: {
	app: ReturnType<typeof createApp>;
	email: string;
	scope: "console" | "player";
	userId: string;
}) => {
	const { authSchema, db } = await loadIntegrationDb();
	const now = new Date();
	const password = "password123";

	await db.insert(authSchema.account).values({
		accountId: userId,
		createdAt: now,
		id: `${scope}-${userId}-credential`,
		password: await hashPassword(password),
		providerId: "credential",
		updatedAt: now,
		userId,
	});
	const response = await app.request(`/api/${scope}/auth/sign-in/email`, {
		body: JSON.stringify({ email, password }),
		headers: {
			"content-type": "application/json",
			origin: "http://localhost:3000",
		},
		method: "POST",
	});

	expect(response.status).toBe(200);
	const cookie = response.headers.get("set-cookie")?.split(";")[0];
	expect(cookie).toBeTruthy();

	return cookie as string;
};

integrationTest("authorization boundaries reject unauthenticated and wrong-scope sessions", async () => {
	const app = createApp();
	const player = await createTestUser("security-player");
	const playerSession = await signIn({
		app,
		email: player.email,
		scope: "player",
		userId: player.id,
	});

	expect((await app.request("/player/me")).status).toBe(401);
	expect(
		(
			await app.request("/admin/wallets/target/adjust", {
				body: JSON.stringify({ amount: 1, reason: "test" }),
				headers: { "content-type": "application/json" },
				method: "POST",
			})
		).status,
	).toBe(401);
	expect(
		(
			await app.request("/admin/wallet-requests", {
				headers: { cookie: playerSession },
			})
		).status,
	).toBe(401);
	expect(
		(
			await app.request("/admin/wallet-limits", {
				headers: { cookie: playerSession },
			})
		).status,
	).toBe(401);
	expect(
		(
			await app.request("/player/wallet-limits", {
				headers: { cookie: playerSession },
			})
		).status,
	).toBe(200);
	expect(
		(
			await app.request("/player/me", {
				headers: { cookie: playerSession },
			})
		).status,
	).toBe(200);
});

integrationTest("viewer cannot use the console to perform wallet operations", async () => {
	const app = createApp();
	const viewer = await createTestUser("security-viewer");
	const { db, domainSchema } = await loadIntegrationDb();
	const now = new Date();

	await db.insert(domainSchema.profiles).values({
		createdAt: now,
		role: "viewer",
		status: "active",
		updatedAt: now,
		userId: viewer.id,
	});

	const viewerSession = await signIn({
		app,
		email: viewer.email,
		scope: "console",
		userId: viewer.id,
	});

	expect(
		(
			await app.request("/admin/wallets/target/adjust", {
				body: JSON.stringify({ amount: 1, reason: "test" }),
				headers: {
					"content-type": "application/json",
					cookie: viewerSession,
				},
				method: "POST",
			})
		).status,
	).toBe(403);
	expect(
		(
			await app.request("/admin/wallet-limits", {
				headers: { cookie: viewerSession },
			})
		).status,
	).toBe(200);
	expect(
		(
			await app.request("/admin/wallet-limits", {
				body: JSON.stringify({
					depositDailyMax: 5_000_000,
					depositMax: 1_000_000,
					depositMin: 1_000,
					withdrawalDailyMax: 5_000_000,
					withdrawalMax: 1_000_000,
					withdrawalMin: 1_000,
				}),
				headers: {
					"content-type": "application/json",
					cookie: viewerSession,
				},
				method: "PUT",
			})
		).status,
	).toBe(403);
});

integrationTest("a player cannot cancel another player's wallet request", async () => {
	const app = createApp();
	const owner = await createTestUser("security-owner");
	const attacker = await createTestUser("security-attacker");
	const { db } = await loadIntegrationDb();

	await db.insert(walletRequests).values({
		amount: 5_000,
		id: "security-owner-request",
		paymentMethod: "cash",
		status: "pending",
		type: "deposit",
		userId: owner.id,
	});

	const attackerSession = await signIn({
		app,
		email: attacker.email,
		scope: "player",
		userId: attacker.id,
	});
	const response = await app.request(
		"/player/wallet-requests/security-owner-request/cancel",
		{
			headers: { cookie: attackerSession },
			method: "POST",
		},
	);

	expect(response.status).toBe(404);
	const [request] = await db
		.select({ status: walletRequests.status })
		.from(walletRequests)
		.where(eq(walletRequests.id, "security-owner-request"));
	expect(request?.status).toBe("pending");
});
