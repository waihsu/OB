import { AsyncLocalStorage } from "node:async_hooks";
import { sql } from "drizzle-orm";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { env } from "../config/env";
import { logError } from "../lib/logger";
import * as schema from "./schema";

declare const __CLOUDFLARE_WORKER_BUILD__: boolean | undefined;

type AppDatabase =
	| NeonDatabase<typeof schema>
	| NodePgDatabase<typeof schema>;

type DatabasePoolStats = {
	adapter: "neon-serverless" | "node-postgres";
	idleCount?: number;
	totalCount?: number;
	waitingCount?: number;
};

type DatabaseState = {
	close: () => Promise<void>;
	db: AppDatabase;
	getStats: () => DatabasePoolStats;
	pool: { query: (queryText: string, values?: unknown[]) => Promise<unknown> };
};

const isCloudflareWorkerBuild =
	typeof __CLOUDFLARE_WORKER_BUILD__ !== "undefined" &&
	__CLOUDFLARE_WORKER_BUILD__ === true;
const isIntegrationTestDatabase =
	typeof process !== "undefined" && Boolean(process.env.TEST_DATABASE_URL);

const createNeonServerlessState = async (): Promise<DatabaseState> => {
	const [{ Pool, neonConfig }, { drizzle }] = await Promise.all([
		import("@neondatabase/serverless"),
		import("drizzle-orm/neon-serverless"),
	]);
	const webSocketConstructor = (
		globalThis as typeof globalThis & {
			WebSocket?: typeof WebSocket;
		}
	).WebSocket;

	if (webSocketConstructor) {
		neonConfig.webSocketConstructor = webSocketConstructor;
	}

	neonConfig.poolQueryViaFetch = true;

	const pool = new Pool({
		connectionString: env.DATABASE_URL,
		max: env.DATABASE_POOL_MAX,
	});

	return {
		close: () => pool.end(),
		db: drizzle(pool, { schema }),
		getStats: () => ({
			adapter: "neon-serverless",
			idleCount: pool.idleCount,
			totalCount: pool.totalCount,
			waitingCount: pool.waitingCount,
		}),
		pool,
	};
};

const createNodePostgresState = async (): Promise<DatabaseState> => {
	const [{ Pool }, { drizzle }] = await Promise.all([
		import("pg"),
		import("drizzle-orm/node-postgres"),
	]);
	const pool = new Pool({
		allowExitOnIdle: isIntegrationTestDatabase,
		connectionString: env.DATABASE_URL,
		connectionTimeoutMillis: env.DATABASE_CONNECTION_TIMEOUT_MS,
		idleTimeoutMillis: env.DATABASE_IDLE_TIMEOUT_MS,
		max: env.DATABASE_POOL_MAX,
		ssl: env.DATABASE_SSL,
	});

	pool.on("error", (error) => {
		logError("database.pool_error", error);
	});

	return {
		close: () => pool.end(),
		db: drizzle(pool, { schema }),
		getStats: () => ({
			adapter: "node-postgres",
			idleCount: pool.idleCount,
			totalCount: pool.totalCount,
			waitingCount: pool.waitingCount,
		}),
		pool,
	};
};

const requestDatabaseStorage = new AsyncLocalStorage<DatabaseState>();

const createDatabaseState = () =>
	isCloudflareWorkerBuild
		? createNeonServerlessState()
		: createNodePostgresState();

const defaultState = isCloudflareWorkerBuild
	? undefined
	: await createDatabaseState();

const getActiveState = () => {
	const state = requestDatabaseStorage.getStore() ?? defaultState;

	if (!state) {
		throw new Error("Database state is not available for this request");
	}

	return state;
};

const createDelegatingProxy = <T extends object>(
	resolveTarget: () => T,
): T =>
	new Proxy({} as T, {
		get(_target, property, receiver) {
			const target = resolveTarget();
			const value = Reflect.get(target, property, receiver);

			return typeof value === "function" ? value.bind(target) : value;
		},
		set(_target, property, value, receiver) {
			return Reflect.set(resolveTarget(), property, value, receiver);
		},
	});

export const db = createDelegatingProxy<AppDatabase>(() => getActiveState().db);
export const pool = createDelegatingProxy<DatabaseState["pool"]>(
	() => getActiveState().pool,
);

export const createRequestDatabaseState = createDatabaseState;

export const runWithDatabaseState = <T>(
	state: DatabaseState,
	callback: () => Promise<T>,
) => requestDatabaseStorage.run(state, callback);

export const pingDatabase = async () => {
	await db.execute(sql`select 1`);
};

export const getDatabasePoolStats = () => getActiveState().getStats();

export const closeDatabase = () => getActiveState().close();
