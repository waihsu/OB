import { AsyncLocalStorage } from "node:async_hooks";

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
	const promise = hub.get(id).fetch(request).then(() => undefined);

	if (state.executionContext?.waitUntil) {
		state.executionContext.waitUntil(promise);
		return;
	}

	void promise;
};
