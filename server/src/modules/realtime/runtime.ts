import { AsyncLocalStorage } from "node:async_hooks";
import { logError } from "../../lib/logger";

type DurableObjectNamespaceLike = {
	get(id: unknown): { fetch: (request: Request) => Promise<Response> };
	idFromName(name: string): unknown;
};

type RealtimeRuntimeState = {
	executionContext?: {
		waitUntil?: (promise: Promise<unknown>) => void;
	};
	hub?: DurableObjectNamespaceLike;
};

const storage = new AsyncLocalStorage<RealtimeRuntimeState>();

export const runWithRealtimeRuntime = async <T>(
	state: RealtimeRuntimeState,
	callback: () => Promise<T>,
) => storage.run(state, callback);

/**
 * Realtime events invalidate client-side read models only; they never carry a
 * money mutation's durability guarantee. The database transaction has already
 * committed when this runs. Publish through waitUntil when available, and log
 * delivery failures for operations without turning them into failed commands.
 */
export const publishRealtimeEvent = (payload: unknown) => {
	const state = storage.getStore();
	const hub = state?.hub;

	if (!hub) {
		return;
	}

	const id = hub.idFromName("global");
	const request = new Request("https://realtime.internal/publish", {
		body: JSON.stringify(payload),
		headers: {
			"Content-Type": "application/json",
		},
		method: "POST",
	});
	const promise = hub
		.get(id)
		.fetch(request)
		.then((response) => {
			if (!response.ok) {
				throw new Error(`Realtime hub responded with ${response.status}`);
			}
		})
		.catch((error) => {
			logError("realtime.publish_failed", error);
		});

	if (state.executionContext?.waitUntil) {
		state.executionContext.waitUntil(promise);
		return;
	}

	void promise;
};
