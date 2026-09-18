import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.TEST_DATABASE_URL;
const integrationRunConfirmed = process.env.RUN_INTEGRATION_TESTS === "true";
const destructiveTestDatabaseConfirmed =
	process.env.ALLOW_DESTRUCTIVE_TEST_DATABASE === "true";
const allowsSchemaOnlyBranchTests =
	process.env.ALLOW_SCHEMA_ONLY_BRANCH_TESTS === "true";

if (!databaseUrl) {
	throw new Error("TEST_DATABASE_URL is required for test migrations");
}

if (!integrationRunConfirmed || !destructiveTestDatabaseConfirmed) {
	throw new Error(
		"Test migrations are disabled by default. Set RUN_INTEGRATION_TESTS=true and ALLOW_DESTRUCTIVE_TEST_DATABASE=true only for an isolated test database.",
	);
}

const parsedDatabaseUrl = new URL(databaseUrl);
const databaseName = parsedDatabaseUrl.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();

if (
	!/(^|[_-])test$/.test(databaseName) &&
	!(allowsSchemaOnlyBranchTests && databaseName === "neondb")
) {
	throw new Error(
		"TEST_DATABASE_URL must use a database name ending in '_test' or '-test'. A Neon schema-only branch may use 'neondb' only with ALLOW_SCHEMA_ONLY_BRANCH_TESTS=true.",
	);
}

const localTestHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const permitsRemoteIntegrationTests = process.env.ALLOW_REMOTE_INTEGRATION_TESTS === "true";

if (!localTestHosts.has(parsedDatabaseUrl.hostname) && !permitsRemoteIntegrationTests) {
	throw new Error(
		"Remote test migrations are disabled. Set ALLOW_REMOTE_INTEGRATION_TESTS=true only for an isolated test database.",
	);
}

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/database/schema/**/*.ts",
	out: "./drizzle",
	dbCredentials: { url: databaseUrl },
	migrations: { schema: "public", table: "__drizzle_migrations" },
	strict: true,
	verbose: true,
});
