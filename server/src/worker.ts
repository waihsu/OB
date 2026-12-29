import type { App } from "./app";
import { logError, logger } from "./lib/logger";

type DurableObjectNamespaceLike = {
	get(id: unknown): { fetch: (request: Request) => Promise<Response> };
	idFromName(name: string): unknown;
};

type WorkerBindings = Record<string, string | undefined> & {
	REALTIME_HUB?: DurableObjectNamespaceLike;
};

type RuntimeGlobals = typeof globalThis & {
	process?: unknown;
};

type WorkerExecutionContext = unknown;

const runtimeGlobals = globalThis as RuntimeGlobals;
const processRuntime = runtimeGlobals as unknown as {
	process?: { env?: Record<string, string | undefined> };
};
let appPromise: Promise<App> | undefined;

const applyWorkerBindingsToProcessEnv = (bindings: WorkerBindings) => {
	processRuntime.process ??= { env: {} };
	processRuntime.process.env ??= {};

	for (const [key, value] of Object.entries(bindings)) {
		if (typeof value === "string") {
			processRuntime.process.env[key] = value;
		}
	}

};

const getApp = async (bindings: WorkerBindings) => {
	applyWorkerBindingsToProcessEnv(bindings);
	appPromise ??= import("./app").then(({ createApp }) => createApp());
	return appPromise;
};

const websocketResponse = async (
	request: Request,
	bindings: WorkerBindings,
	clientKind: "admin" | "player",
) => {
	const hub = bindings.REALTIME_HUB;

	if (!hub) {
		return new Response("Realtime hub is not configured", { status: 503 });
	}

	if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
		return new Response("Expected WebSocket", { status: 426 });
	}

	const [
		{ consoleAuthScope, getSessionFromHeaders, playerAuthScope },
		{ db },
		{ profiles },
		{ eq },
	] = await Promise.all([
		import("./modules/auth/session"),
		import("./database/postgres"),
		import("./database/schema/domain"),
		import("drizzle-orm"),
	]);
	const session = await getSessionFromHeaders(
		request.headers,
		clientKind === "admin" ? consoleAuthScope : playerAuthScope,
	);

	if (!session?.user?.id) {
		return new Response("Unauthorized", { status: 401 });
	}

	const headers = new Headers(request.headers);
	headers.set("x-ob-client-kind", clientKind);
	headers.set("x-ob-user-id", session.user.id);

	if (clientKind === "admin") {
		const [profile] = await db
			.select()
			.from(profiles)
			.where(eq(profiles.userId, session.user.id))
			.limit(1);

		if (!profile || profile.status !== "active") {
			return new Response("Forbidden", { status: 403 });
		}

		headers.set("x-ob-role", profile.role);
	}

	const id = hub.idFromName("global");
	const url = new URL(request.url);
	url.protocol = "https:";
	url.hostname = "realtime.internal";
	url.pathname = "/connect";
	url.search = "";

	try {
		return await hub.get(id).fetch(
			new Request(url.toString(), {
				headers,
				method: "GET",
			}),
		);
	} catch (err) {
		// Durable Object fetch failed (network or DO runtime error)
		logError("realtime.hub_fetch_failed", err);
		return new Response("Realtime hub unavailable", { status: 503 });
	}
};

export { RealtimeHub } from "./modules/realtime/durable-object";

export default {
	async fetch(
		request: Request,
		bindings: WorkerBindings,
		executionContext: WorkerExecutionContext,
	) {
		applyWorkerBindingsToProcessEnv(bindings);
		const [
			app,
			{ createRequestDatabaseState, runWithDatabaseState },
			{ runWithRealtimeRuntime },
		] = await Promise.all([
			getApp(bindings),
			import("./database/postgres"),
			import("./modules/realtime/runtime"),
		]);
		const databaseState = await createRequestDatabaseState();
		const path = new URL(request.url).pathname;

		try {
			return await runWithDatabaseState(databaseState, async () =>
				runWithRealtimeRuntime(
					{
						executionContext: executionContext as {
							waitUntil?: (promise: Promise<unknown>) => void;
						},
						hub: bindings.REALTIME_HUB,
					},
					async () => {
						if (path === "/player/ws") {
							return websocketResponse(request, bindings, "player");
						}

						if (path === "/admin/ws") {
							return websocketResponse(request, bindings, "admin");
						}

						return app.fetch(request, bindings, executionContext as never);
					},
				),
			);
		} finally {
			await databaseState.close();
		}
	},
	async scheduled(
		_controller: unknown,
		bindings: WorkerBindings,
		executionContext: WorkerExecutionContext,
	) {
		applyWorkerBindingsToProcessEnv(bindings);
		const [
			{ createRequestDatabaseState, runWithDatabaseState },
			{ runWithRealtimeRuntime },
			{ runScheduledDrawLifecycle },
		] = await Promise.all([
			import("./database/postgres"),
			import("./modules/realtime/runtime"),
			import("./modules/draw/lifecycle"),
		]);
		const databaseState = await createRequestDatabaseState();

		try {
			const lifecycle = await runWithDatabaseState(databaseState, async () =>
				runWithRealtimeRuntime(
					{
						executionContext: executionContext as {
							waitUntil?: (promise: Promise<unknown>) => void;
						},
						hub: bindings.REALTIME_HUB,
					},
					() => runScheduledDrawLifecycle(),
				),
			);

			logger.info("draw.lifecycle.completed", {
				closedDraws: lifecycle.closedDraws.length,
				settledDraws: lifecycle.settlements.filter((item) => item.settled).length,
				thaiStockCreated: lifecycle.thaiStockSync.created,
				thaiStockUpdated: lifecycle.thaiStockSync.updated,
			});
		} catch (error) {
			logError("draw.lifecycle.failed", error);
			throw error;
		} finally {
			await databaseState.close();
		}
	},
};
