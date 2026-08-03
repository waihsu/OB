export const readRuntimeEnv = (key: string) => Bun.env[key] ?? process.env[key];

export const getMaintenanceDatabaseUrl = (applicationDatabaseUrl: string) =>
	readRuntimeEnv("DATABASE_OWNER_URL")?.trim() || applicationDatabaseUrl;

export const buildPostgresCliEnv = (databaseUrl: string) => {
	const database = new URL(databaseUrl);
	const cliEnv: Record<string, string> = {};

	for (const [key, value] of Object.entries(process.env)) {
		if (typeof value === "string") {
			cliEnv[key] = value;
		}
	}

	for (const [key, value] of Object.entries(Bun.env)) {
		if (typeof value === "string") {
			cliEnv[key] = value;
		}
	}

	cliEnv.PGHOST = database.hostname;
	cliEnv.PGPORT = database.port || "5432";
	cliEnv.PGDATABASE = decodeURIComponent(
		database.pathname.replace(/^\/+/, ""),
	);
	cliEnv.PGUSER = decodeURIComponent(database.username);

	if (database.password) {
		cliEnv.PGPASSWORD = decodeURIComponent(database.password);
	}

	cliEnv.PGSSLMODE = cliEnv.PGSSLMODE || "disable";

	return cliEnv;
};

export const runPostgresCli = async (
	command: string[],
	env: Record<string, string>,
) => {
	let child: Bun.Subprocess<"inherit", "inherit", "inherit">;

	try {
		child = Bun.spawn(command, {
			env,
			stderr: "inherit",
			stdout: "inherit",
		});
	} catch {
		throw new Error(
			`Unable to start ${command[0]}. Install PostgreSQL client tools and ensure it is on PATH.`,
		);
	}

	const exitCode = await child.exited;

	if (exitCode !== 0) {
		throw new Error(`${command[0]} exited with code ${exitCode}`);
	}
};
