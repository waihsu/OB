type CheckStatus = "fail" | "pass" | "warn";

type ReadinessCheck = {
	message: string;
	name: string;
	status: CheckStatus;
};

const checks: ReadinessCheck[] = [];

const addCheck = (name: string, status: CheckStatus, message: string) => {
	checks.push({ message, name, status });
};

const hasLocalOrigin = (value: string) =>
	value.includes("localhost") ||
	value.includes("127.0.0.1") ||
	value.includes("0.0.0.0");

const hasEnvValue = (key: string) =>
	Boolean((Bun.env[key] ?? process.env[key])?.trim());

const hasTable = async (
	databaseModule: typeof import("../database/postgres"),
	tableName: string,
) => {
	const result = (await databaseModule.pool.query(
		"select to_regclass($1) as table_name",
		[`public.${tableName}`],
	)) as { rows?: Array<{ table_name?: string | null }> };

	return Boolean(result.rows?.[0]?.table_name);
};

const checkRequiredTable = async (
	databaseModule: typeof import("../database/postgres"),
	tableName: string,
) => {
	if (await hasTable(databaseModule, tableName)) {
		addCheck(tableName, "pass", `${tableName} table is present`);
		return;
	}

	addCheck(
		tableName,
		"fail",
		`${tableName} table is missing; run database migrations`,
	);
};

const checkCliTool = async (command: string) => {
	try {
		const child = Bun.spawn([command, "--version"], {
			stderr: "pipe",
			stdout: "pipe",
		});
		const exitCode = await child.exited;

		if (exitCode === 0) {
			addCheck(command, "pass", `${command} is available`);
			return;
		}
	} catch {
		// Fall through to the warning below.
	}

	addCheck(
		command,
		"warn",
		`${command} is not available on PATH; backup/restore scripts will fail here`,
	);
};

const main = async () => {
	let envModule: typeof import("../config/env");

	try {
		envModule = await import("../config/env");
		addCheck("environment", "pass", "required environment values are present");
	} catch (error) {
		addCheck(
			"environment",
			"fail",
			error instanceof Error ? error.message : "environment config failed",
		);

		console.log(
			JSON.stringify(
				{
					checks,
					ok: false,
				},
				null,
				2,
			),
		);
		process.exitCode = 1;
		return;
	}

	const { env } = envModule;

	if (env.NODE_ENV === "production") {
		addCheck("node_env", "pass", "NODE_ENV is production");
	} else {
		addCheck("node_env", "warn", `NODE_ENV is ${env.NODE_ENV}`);
	}

	if (env.NODE_ENV === "production" && hasLocalOrigin(env.BETTER_AUTH_URL)) {
		addCheck(
			"better_auth_url",
			"fail",
			"BETTER_AUTH_URL must not point to localhost in production",
		);
	} else {
		addCheck("better_auth_url", "pass", "BETTER_AUTH_URL is configured");
	}

	const unsafeCorsOrigins = env.CORS_ORIGINS.filter(hasLocalOrigin);

	if (env.NODE_ENV === "production" && unsafeCorsOrigins.length > 0) {
		addCheck(
			"cors_origins",
			"fail",
			"CORS_ORIGINS contains localhost values in production",
		);
	} else {
		addCheck(
			"cors_origins",
			"pass",
			`${env.CORS_ORIGINS.length} CORS origin(s) configured`,
		);
	}

	if (hasEnvValue("UPLOADTHING_TOKEN")) {
		addCheck("uploadthing", "pass", "UPLOADTHING_TOKEN is configured");
	} else {
		addCheck(
			"uploadthing",
			env.NODE_ENV === "production" ? "fail" : "warn",
			"UPLOADTHING_TOKEN is missing; wallet proof uploads will fail",
		);
	}

	if (env.HEALTH_CHECK_TOKEN) {
		addCheck("health_check_token", "pass", "HEALTH_CHECK_TOKEN is configured");
	} else {
		addCheck(
			"health_check_token",
			env.NODE_ENV === "production" ? "fail" : "warn",
			"HEALTH_CHECK_TOKEN is missing; protected readiness endpoints will be public in development only",
		);
	}

	if (!env.RATE_LIMIT_ENABLED) {
		addCheck(
			"rate_limit",
			env.NODE_ENV === "production" ? "fail" : "warn",
			"RATE_LIMIT_ENABLED is false",
		);
	} else if (env.NODE_ENV === "production" && env.RATE_LIMIT_STORE !== "database") {
		addCheck(
			"rate_limit",
			"fail",
			"RATE_LIMIT_STORE must be database in production",
		);
	} else {
		addCheck("rate_limit", "pass", `RATE_LIMIT_STORE is ${env.RATE_LIMIT_STORE}`);
	}

	await Promise.all([checkCliTool("pg_dump"), checkCliTool("pg_restore")]);

	const databaseModule = await import("../database/postgres");

	try {
		await databaseModule.pingDatabase();
		addCheck(
			"database",
			"pass",
			`database is reachable; pool=${JSON.stringify(
				databaseModule.getDatabasePoolStats(),
			)}`,
		);

		if (env.RATE_LIMIT_ENABLED && env.RATE_LIMIT_STORE === "database") {
			await checkRequiredTable(databaseModule, "rate_limit_buckets");
		}

		await checkRequiredTable(databaseModule, "daily_report_signoffs");
	} catch (error) {
		addCheck(
			"database",
			"fail",
			error instanceof Error ? error.message : "database ping failed",
		);
	} finally {
		await databaseModule.closeDatabase().catch(() => undefined);
	}

	const ok = !checks.some((check) => check.status === "fail");

	console.log(
		JSON.stringify(
			{
				checks,
				ok,
			},
			null,
			2,
		),
	);

	process.exitCode = ok ? 0 : 1;
};

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
