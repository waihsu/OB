type SslConfig = false | { rejectUnauthorized: boolean };

const runtimeGlobals = globalThis as typeof globalThis & {
	Bun?: { env?: Record<string, string | undefined> };
	process?: { env?: Record<string, string | undefined> };
};

const readEnv = (key: string) =>
	runtimeGlobals.Bun?.env?.[key] ?? runtimeGlobals.process?.env?.[key];

const requireEnv = (key: string) => {
	const value = readEnv(key);

	if (!value?.trim()) {
		throw new Error(`Missing required environment variable: ${key}`);
	}

	return value.trim();
};

const optionalEnv = (key: string, fallback: string) =>
	readEnv(key)?.trim() || fallback;

const numberEnv = (key: string, fallback: number) => {
	const raw = readEnv(key);

	if (!raw?.trim()) {
		return fallback;
	}

	const value = Number.parseInt(raw, 10);

	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${key} must be a positive integer`);
	}

	return value;
};

const booleanEnv = (key: string, fallback: boolean) => {
	const raw = readEnv(key);

	if (!raw?.trim()) {
		return fallback;
	}

	const value = raw.trim().toLowerCase();

	if (["1", "true", "yes", "on"].includes(value)) {
		return true;
	}

	if (["0", "false", "no", "off"].includes(value)) {
		return false;
	}

	throw new Error(`${key} must be a boolean value`);
};

const rateLimitStoreEnv = (nodeEnv: string) => {
	const raw = readEnv("RATE_LIMIT_STORE")?.trim().toLowerCase();

	if (!raw) {
		return nodeEnv === "production" ? "database" : "memory";
	}

	if (raw === "memory" || raw === "database") {
		return raw;
	}

	throw new Error("RATE_LIMIT_STORE must be either 'memory' or 'database'");
};

const parseOrigins = (value: string) => {
	const origins = value
		.split(",")
		.map((origin) => origin.trim())
		.filter(Boolean);

	if (origins.length === 0) {
		throw new Error("CORS_ORIGINS must include at least one origin");
	}

	if (origins.includes("*")) {
		throw new Error("CORS_ORIGINS cannot be '*' when credentials are enabled");
	}

	return origins;
};

const parsePgSsl = (): SslConfig => {
	const sslMode = optionalEnv("PGSSLMODE", "disable").toLowerCase();

	if (sslMode === "disable") {
		return false;
	}

	return {
		rejectUnauthorized: sslMode !== "no-verify",
	};
};

const isLocalOrigin = (value: string) => {
	const { hostname } = new URL(value);

	return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
};

const betterAuthSecret = requireEnv("BETTER_AUTH_SECRET");

if (betterAuthSecret.length < 32) {
	throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long");
}

const betterAuthUrl = optionalEnv("BETTER_AUTH_URL", "http://localhost:3000");
const betterAuthOrigin = new URL(betterAuthUrl).origin;
const playerAppUrl = optionalEnv("PLAYER_APP_URL", "http://localhost:5173");
const consoleAppUrl = optionalEnv("CONSOLE_APP_URL", "http://localhost:5174");
const mobileAppScheme = optionalEnv("MOBILE_APP_SCHEME", "ob://");
const resendApiKey = readEnv("RESEND_API_KEY")?.trim();
const googleClientId = readEnv("GOOGLE_CLIENT_ID")?.trim();
const googleClientSecret = readEnv("GOOGLE_CLIENT_SECRET")?.trim();
const corsOrigins = parseOrigins(
	optionalEnv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000"),
);
const nodeEnv = optionalEnv("NODE_ENV", "development");
const healthCheckToken = readEnv("HEALTH_CHECK_TOKEN")?.trim();
const databaseUrl = requireEnv("DATABASE_URL");
const databaseRuntimeRole = readEnv("DATABASE_RUNTIME_ROLE")?.trim();
const forbiddenProductionDatabaseRoles = new Set(["neondb_owner", "postgres"]);

const getDatabaseUsername = (connectionString: string) => {
	try {
		return new URL(connectionString).username;
	} catch {
		throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL");
	}
};

if (nodeEnv === "production" && isLocalOrigin(betterAuthOrigin)) {
	throw new Error("BETTER_AUTH_URL must not point to localhost in production");
}

if (nodeEnv === "production" && corsOrigins.some(isLocalOrigin)) {
	throw new Error("CORS_ORIGINS must not include localhost values in production");
}

if (nodeEnv === "production" && resendApiKey && isLocalOrigin(playerAppUrl)) {
	throw new Error("PLAYER_APP_URL must not point to localhost when email is enabled");
}

if (nodeEnv === "production" && resendApiKey && isLocalOrigin(consoleAppUrl)) {
	throw new Error("CONSOLE_APP_URL must not point to localhost when email is enabled");
}

if (nodeEnv === "production" && !healthCheckToken) {
	throw new Error("HEALTH_CHECK_TOKEN is required in production");
}

if (nodeEnv === "production" && !databaseRuntimeRole) {
	throw new Error("DATABASE_RUNTIME_ROLE is required in production");
}

if (
	nodeEnv === "production" &&
	forbiddenProductionDatabaseRoles.has(databaseRuntimeRole?.toLowerCase() ?? "")
) {
	throw new Error(
		"DATABASE_RUNTIME_ROLE must be a restricted application role, not a database owner role",
	);
}

if (
	nodeEnv === "production" &&
	getDatabaseUsername(databaseUrl) !== databaseRuntimeRole
) {
	throw new Error(
		"DATABASE_URL must use the configured DATABASE_RUNTIME_ROLE in production",
	);
}

if (!/^[a-z][a-z\d+.-]*:\/\/$/i.test(mobileAppScheme)) {
	throw new Error("MOBILE_APP_SCHEME must be a custom scheme origin such as ob://");
}

if (Boolean(googleClientId) !== Boolean(googleClientSecret)) {
	throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured together");
}

if (!corsOrigins.includes(betterAuthOrigin)) {
	corsOrigins.push(betterAuthOrigin);
}

for (const appUrl of [playerAppUrl, consoleAppUrl]) {
	const appOrigin = new URL(appUrl).origin;

	if (!corsOrigins.includes(appOrigin)) {
		corsOrigins.push(appOrigin);
	}
}

if (nodeEnv === "development") {
	for (let port = 5173; port <= 5179; port += 1) {
		const viteOrigin = `http://localhost:${port}`;

		if (!corsOrigins.includes(viteOrigin)) {
			corsOrigins.push(viteOrigin);
		}
	}
}

export const env = {
	APP_NAME: optionalEnv("APP_NAME", "OB"),
	BETTER_AUTH_SECRET: betterAuthSecret,
	BETTER_AUTH_URL: betterAuthUrl,
	CONSOLE_APP_URL: consoleAppUrl.replace(/\/$/, ""),
	CONSOLE_MAX_ACTIVE_SESSIONS: numberEnv("CONSOLE_MAX_ACTIVE_SESSIONS", 5),
	CORS_ORIGINS: corsOrigins,
	DATABASE_CONNECTION_TIMEOUT_MS: numberEnv(
		"DATABASE_CONNECTION_TIMEOUT_MS",
		5_000,
	),
	DATABASE_IDLE_TIMEOUT_MS: numberEnv("DATABASE_IDLE_TIMEOUT_MS", 30_000),
	DATABASE_POOL_MAX: numberEnv("DATABASE_POOL_MAX", 10),
	DATABASE_SSL: parsePgSsl(),
	DATABASE_URL: databaseUrl,
	GOOGLE_CLIENT_ID: googleClientId,
	GOOGLE_CLIENT_SECRET: googleClientSecret,
	HEALTH_CHECK_TOKEN: healthCheckToken,
	MOBILE_APP_SCHEME: mobileAppScheme,
	NODE_ENV: nodeEnv,
	PLAYER_MAX_ACTIVE_SESSIONS: numberEnv("PLAYER_MAX_ACTIVE_SESSIONS", 10),
	PLAYER_APP_URL: playerAppUrl.replace(/\/$/, ""),
	PORT: numberEnv("PORT", 3_000),
	RATE_LIMIT_ADMIN_WRITE_MAX: numberEnv("RATE_LIMIT_ADMIN_WRITE_MAX", 120),
	RATE_LIMIT_AUTH_MAX: numberEnv("RATE_LIMIT_AUTH_MAX", 20),
	RATE_LIMIT_ENABLED: booleanEnv("RATE_LIMIT_ENABLED", true),
	RATE_LIMIT_GLOBAL_MAX: numberEnv("RATE_LIMIT_GLOBAL_MAX", 600),
	RATE_LIMIT_PLAYER_BET_MAX: numberEnv("RATE_LIMIT_PLAYER_BET_MAX", 60),
	RATE_LIMIT_PLAYER_WRITE_MAX: numberEnv("RATE_LIMIT_PLAYER_WRITE_MAX", 120),
	RATE_LIMIT_STORE: rateLimitStoreEnv(nodeEnv),
	RATE_LIMIT_UPLOAD_MAX: numberEnv("RATE_LIMIT_UPLOAD_MAX", 30),
	RATE_LIMIT_WINDOW_MS: numberEnv("RATE_LIMIT_WINDOW_MS", 60_000),
	RESEND_API_KEY: resendApiKey,
	RESEND_FROM_EMAIL: optionalEnv("RESEND_FROM_EMAIL", "OB <onboarding@resend.dev>"),
	REQUEST_LOGGING_ENABLED: booleanEnv("REQUEST_LOGGING_ENABLED", true),
} as const;
