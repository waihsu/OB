import { expect, test } from "bun:test";

const testDatabaseUrl = Bun.env.TEST_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
const applicationDatabaseUrl = Bun.env.DATABASE_URL ?? process.env.DATABASE_URL;

export const integrationEnabled = Boolean(testDatabaseUrl);

if (testDatabaseUrl) {
	const normalizedTestUrl = new URL(testDatabaseUrl);
	const testDatabaseName = normalizedTestUrl.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();

	if (!/(^|[_-])test$/.test(testDatabaseName)) {
		throw new Error("TEST_DATABASE_URL must use a database name ending in '_test' or '-test'");
	}

	const localTestHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
	const permitsRemoteIntegrationTests =
		Bun.env.ALLOW_REMOTE_INTEGRATION_TESTS === "true" ||
		process.env.ALLOW_REMOTE_INTEGRATION_TESTS === "true";

	if (!localTestHosts.has(normalizedTestUrl.hostname) && !permitsRemoteIntegrationTests) {
		throw new Error(
			"Remote integration tests are disabled. Set ALLOW_REMOTE_INTEGRATION_TESTS=true only for an isolated test database",
		);
	}

	if (applicationDatabaseUrl) {
		const applicationUrl = new URL(applicationDatabaseUrl);
		const testTarget = `${normalizedTestUrl.hostname}:${normalizedTestUrl.port}/${testDatabaseName}`;
		const applicationTarget = `${applicationUrl.hostname}:${applicationUrl.port}/${applicationUrl.pathname.replace(/^\/+|\/+$/g, "")}`;

		if (testTarget === applicationTarget) {
			throw new Error("TEST_DATABASE_URL must never point to the application's DATABASE_URL");
		}
	}

	normalizedTestUrl.searchParams.set("sslmode", "disable");
	Bun.env.DATABASE_URL = normalizedTestUrl.toString();
	process.env.DATABASE_URL = normalizedTestUrl.toString();
	// Local integration Postgres commonly does not expose TLS. Tests must not
	// inherit the production PGSSLMODE from .env when using TEST_DATABASE_URL.
	Bun.env.PGSSLMODE = "disable";
	process.env.PGSSLMODE = "disable";
	Bun.env.BETTER_AUTH_SECRET ??= "test-secret-at-least-32-characters-long";
	Bun.env.BETTER_AUTH_URL ??= "http://localhost:3000";
	Bun.env.GOOGLE_CLIENT_ID ??= "test-google-client-id";
	Bun.env.GOOGLE_CLIENT_SECRET ??= "test-google-client-secret";
}

export const expectRejectsWithMessage = async (
	action: Promise<unknown>,
	message: string,
) => {
	let caughtError: unknown;

	try {
		await action;
	} catch (error) {
		caughtError = error;
	}

	expect(caughtError).toBeInstanceOf(Error);
	expect((caughtError as Error).message).toContain(message);
};

export const loadIntegrationDb = async () => {
	const database = await import("../database/postgres");
	const authSchema = await import("../database/schema/auth");
	const domainSchema = await import("../database/schema/domain");

	return {
		...database,
		authSchema,
		domainSchema,
	};
};

const resetDatabase = async () => {
	const { pool } = await loadIntegrationDb();

	await pool.query(`
		truncate table
			audit_logs,
			daily_report_signoffs,
			ledger_entries,
			treasury_reconciliations,
			treasury_entries,
			treasury_accounts,
			wallet_requests,
			bets,
			draws,
			wallets,
			profiles,
			bet_limits,
			rate_limit_buckets,
			settings,
			support_chat_messages,
			support_chat_threads,
			idempotency_keys,
			account,
			session,
			verification,
			"user"
		restart identity cascade
	`);
};

export const integrationTest = integrationEnabled
	? (name: string, callback: () => unknown | Promise<unknown>) =>
			test(name, async () => {
				await resetDatabase();
				try {
					await callback();
				} finally {
					// Do not leave test identities or financial fixtures visible in a test DB.
					await resetDatabase();
				}
			})
	: test.skip;

export const createTestUser = async (
	id: string,
	email = `${id}@example.test`,
) => {
	const { authSchema, db } = await loadIntegrationDb();
	const now = new Date();

	await db.insert(authSchema.user).values({
		createdAt: now,
		email,
		emailVerified: true,
		id,
		name: id,
		updatedAt: now,
	});

	return {
		email,
		id,
	};
};
