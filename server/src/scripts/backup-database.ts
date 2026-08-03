import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { env } from "../config/env";
import {
	buildPostgresCliEnv,
	getMaintenanceDatabaseUrl,
	readRuntimeEnv,
	runPostgresCli,
} from "./lib/pg-cli";

const timestampForFile = () =>
	new Date().toISOString().replaceAll(":", "").replace(/\.\d{3}Z$/, "Z");

const main = async () => {
	const backupDir = resolve(readRuntimeEnv("BACKUP_DIR") || "backups");
	const filename = `ob-backup-${timestampForFile()}.dump`;
	const outputPath = resolve(backupDir, filename);

	await mkdir(backupDir, { recursive: true });

	await runPostgresCli(
		[
			"pg_dump",
			"--format=custom",
			"--no-owner",
			"--no-privileges",
			"--file",
			outputPath,
		],
		buildPostgresCliEnv(getMaintenanceDatabaseUrl(env.DATABASE_URL)),
	);

	console.log(
		JSON.stringify(
			{
				ok: true,
				backupFile: outputPath,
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
