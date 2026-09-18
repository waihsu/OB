import { stat } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { env } from "../config/env";
import {
	buildPostgresCliEnv,
	getMaintenanceDatabaseUrl,
	readRuntimeEnv,
	runPostgresCli,
} from "./lib/pg-cli";

const requireRuntimeEnv = (key: string) => {
	const value = readRuntimeEnv(key)?.trim();

	if (!value) {
		throw new Error(`Missing required environment variable: ${key}`);
	}

	return value;
};

const main = async () => {
	const backupFile = resolve(requireRuntimeEnv("BACKUP_FILE"));
	await stat(backupFile);

	const pgEnv = buildPostgresCliEnv(getMaintenanceDatabaseUrl(env.DATABASE_URL));
	const databaseName = pgEnv.PGDATABASE;

	if (!databaseName) {
		throw new Error("DATABASE_URL must include a database name");
	}

	const expectedConfirmation = `restore@${databaseName}:${basename(backupFile)}`;

	if (readRuntimeEnv("RESTORE_CONFIRM") !== expectedConfirmation) {
		throw new Error(
			`Set RESTORE_CONFIRM=${expectedConfirmation} to confirm this destructive restore target.`,
		);
	}

	if (
		env.NODE_ENV === "production" &&
		readRuntimeEnv("RESTORE_ALLOW_PRODUCTION") !== "1"
	) {
		throw new Error(
			"Production restore is blocked. Set RESTORE_ALLOW_PRODUCTION=1 only during an approved incident runbook.",
		);
	}

	await runPostgresCli(
		[
			"pg_restore",
			"--clean",
			"--if-exists",
			"--no-owner",
			"--no-privileges",
			"--dbname",
			databaseName,
			backupFile,
		],
		pgEnv,
	);

	console.log(
		JSON.stringify(
			{
				ok: true,
				restoredFrom: backupFile,
				database: databaseName,
			},
			null,
			2,
		),
	);
};

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
