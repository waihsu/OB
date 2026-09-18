const testDatabaseUrl = Bun.env.TEST_DATABASE_URL ?? process.env.TEST_DATABASE_URL;
const applicationDatabaseUrl = Bun.env.DATABASE_URL ?? process.env.DATABASE_URL;
const integrationRunConfirmed =
	(Bun.env.RUN_INTEGRATION_TESTS ?? process.env.RUN_INTEGRATION_TESTS) === "true";
const destructiveTestDatabaseConfirmed =
	(Bun.env.ALLOW_DESTRUCTIVE_TEST_DATABASE ??
		process.env.ALLOW_DESTRUCTIVE_TEST_DATABASE) === "true";
const allowsSchemaOnlyBranchTests =
	(Bun.env.ALLOW_SCHEMA_ONLY_BRANCH_TESTS ??
		process.env.ALLOW_SCHEMA_ONLY_BRANCH_TESTS) === "true";

/**
 * This module is preloaded before every integration-test module. It must set
 * DATABASE_URL before a service can import config/env and create a database
 * pool. Keeping this separate from integration-setup prevents ESM import
 * order from accidentally selecting the developer's regular .env database.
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

	if (
		!/(^|[_-])test$/.test(testDatabaseName) &&
		!(allowsSchemaOnlyBranchTests && testDatabaseName === "neondb")
	) {
		throw new Error(
			"TEST_DATABASE_URL must use a database name ending in '_test' or '-test'. A Neon schema-only branch may use 'neondb' only with ALLOW_SCHEMA_ONLY_BRANCH_TESTS=true.",
		);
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

	if (localTestHosts.has(normalizedTestUrl.hostname)) {
		normalizedTestUrl.searchParams.set("sslmode", "disable");
		Bun.env.PGSSLMODE = "disable";
		process.env.PGSSLMODE = "disable";
	} else {
		normalizedTestUrl.searchParams.set("sslmode", "require");
		Bun.env.PGSSLMODE = "verify-full";
		process.env.PGSSLMODE = "verify-full";
	}

	Bun.env.DATABASE_URL = normalizedTestUrl.toString();
	process.env.DATABASE_URL = normalizedTestUrl.toString();
	// A maintenance URL must never be reachable from application integration tests.
	delete Bun.env.DATABASE_OWNER_URL;
	delete process.env.DATABASE_OWNER_URL;
	// Do not apply production-only configuration checks to this isolated target.
	Bun.env.NODE_ENV = "test";
	process.env.NODE_ENV = "test";
	Bun.env.BETTER_AUTH_SECRET ??= "test-secret-at-least-32-characters-long";
	Bun.env.BETTER_AUTH_URL ??= "http://localhost:3000";
	Bun.env.GOOGLE_CLIENT_ID ??= "test-google-client-id";
	Bun.env.GOOGLE_CLIENT_SECRET ??= "test-google-client-secret";
}
