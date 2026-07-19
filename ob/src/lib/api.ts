import { authClient } from "./auth-client";
import { apiOrigin } from "./runtime";

const toUrl = (path: string) => `${apiOrigin}${path.startsWith("/") ? path : `/${path}`}`;

export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

type ApiPayload<ResponseBody> = {
	data?: ResponseBody;
	error?: { message?: string };
	message?: string;
	ok?: boolean;
};

export const playerApiFetch = async <ResponseBody>(
	path: string,
	init: RequestInit = {},
) => {
	const headers = new Headers(init.headers);
	const cookie = authClient.getCookie();

	if (cookie) {
		headers.set("cookie", cookie);
	}

	if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
		headers.set("content-type", "application/json");
	}

	let response: Response;

	try {
		response = await fetch(toUrl(path), {
			...init,
			credentials: "omit",
			headers,
		});
	} catch {
		throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
	}

	const responseText = await response.text();
	let payload: ApiPayload<ResponseBody> | null = null;

	if (responseText) {
		try {
			payload = JSON.parse(responseText) as ApiPayload<ResponseBody>;
		} catch {
			if (response.ok) {
				throw new ApiError("The server returned an invalid response.", response.status);
			}
		}
	}

	if (!response.ok) {
		const fallback = response.status === 401
			? "Your session has expired. Please sign in again."
			: response.status >= 500
				? "The server could not complete this request. Please try again shortly."
				: `Request failed (HTTP ${response.status}).`;

		throw new ApiError(payload?.message ?? payload?.error?.message ?? fallback, response.status);
	}

	if (!payload?.ok || !("data" in payload)) {
		throw new ApiError("The server returned an invalid response.", response.status);
	}

	return payload.data as ResponseBody;
};
