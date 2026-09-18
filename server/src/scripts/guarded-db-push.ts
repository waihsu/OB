import { readRuntimeEnv } from "./lib/pg-cli";

const localDatabaseHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const nodeEnv = readRuntimeEnv("NODE_ENV")?.trim().toLowerCase() || "development";
const databaseUrl =
	readRuntimeEnv("DATABASE_OWNER_URL")?.trim() || readRuntimeEnv("DATABASE_URL")?.trim();

if (!databaseUrl) {
	throw new Error("DATABASE_OWNER_URL or DATABASE_URL is required for db:push.");
}

const database = new URL(databaseUrl);
const databaseName = decodeURIComponent(database.pathname.replace(/^\/+/, ""));

if (nodeEnv === "production") {
	throw new Error(
		"db:push is disabled in production. Generate and review a migration, create a backup, then run db:migrate.",
	);
}

if (
	!localDatabaseHosts.has(database.hostname) &&
	(readRuntimeEnv("ALLOW_REMOTE_SCHEMA_PUSH") !== "true" ||
		readRuntimeEnv("SCHEMA_PUSH_CONFIRM") !== `push@${databaseName}`)
) {
	throw new Error(
		"Remote db:push is blocked. Use an isolated branch and set ALLOW_REMOTE_SCHEMA_PUSH=true plus SCHEMA_PUSH_CONFIRM=push@<database>.",
	);
}

const child = Bun.spawn(["bunx", "--bun", "drizzle-kit", "push"], {
	stderr: "inherit",
	stdout: "inherit",
});
const exitCode = await child.exited;

if (exitCode !== 0) {
	process.exitCode = exitCode;
}
