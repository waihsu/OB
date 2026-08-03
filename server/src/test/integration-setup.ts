import { expect, test } from "bun:test";

const testDatabaseUrl = Bun.env.TEST_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
const applicationDatabaseUrl = Bun.env.DATABASE_URL ?? process.env.DATABASE_URL;
const integrationRunConfirmed =
	(Bun.env.RUN_INTEGRATION_TESTS ?? process.env.RUN_INTEGRATION_TESTS) === "true";
const destructiveTestDatabaseConfirmed =
	(Bun.env.ALLOW_DESTRUCTIVE_TEST_DATABASE ??
		process.env.ALLOW_DESTRUCTIVE_TEST_DATABASE) === "true";

/**
 * Integration tests reset every table before and after each case. A test
 * database URL alone must never be enough to permit that destructive action:
 * Bun automatically loads .env files, so an accidental `bun test` could
 * otherwise wipe whichever database was configured there.
 */
if (testDatabaseUrl && !integrationRunConfirmed) {
	throw new Error(
		"Integration tests are disabled by default. Set RUN_INTEGRATION_TESTS=true and ALLOW_DESTRUCTIVE_TEST_DATABASE=true only for an isolated test database.",
	);
}

if (integrationRunConfirmed && !testDatabaseUrl) {
	throw new Error("RUN_INTEGRATION_TESTS=true requires TEST_DATABASE_URL.");
}

if (integrationRunConfirmed && !destructiveTestDatabaseConfirmed) {
	throw new Error(
		"Integration tests reset all test tables. Set ALLOW_DESTRUCTIVE_TEST_DATABASE=true only after verifying TEST_DATABASE_URL is isolated.",
	);
}

export const integrationEnabled = integrationRunConfirmed && Boolean(testDatabaseUrl);

if (integrationEnabled && testDatabaseUrl) {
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
