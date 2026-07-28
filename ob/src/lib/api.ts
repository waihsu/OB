import { authClient } from "./auth-client";
import { apiOrigin } from "./runtime";

export const playerApiUrl = (path: string) => `${apiOrigin}${path.startsWith("/") ? path : `/${path}`}`;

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

/**
 * Headers shared by fetch requests and native Expo file uploads. The Better Auth
 * Expo plugin stores the session cookie in SecureStore, so React Native does not
 * attach it automatically like a browser would.
 */
export const playerApiHeaders = () => {
	const headers: Record<string, string> = { "x-client": "ob-mobile" };
	const cookie = authClient.getCookie();

	if (cookie) headers.cookie = cookie;
	return headers;
};

export const parsePlayerApiResponse = <ResponseBody>(status: number, responseText: string) => {
	let payload: ApiPayload<ResponseBody> | null = null;

	if (responseText) {
		try {
			payload = JSON.parse(responseText) as ApiPayload<ResponseBody>;
		} catch {
			if (status >= 200 && status < 300) {
				throw new ApiError("The server returned an invalid response.", status);
			}
		}
	}

	if (status < 200 || status >= 300) {
		const fallback = status === 401
			? "Your session has expired. Please sign in again."
			: status >= 500
				? "The server could not complete this request. Please try again shortly."
				: `Request failed (HTTP ${status}).`;

		throw new ApiError(payload?.message ?? payload?.error?.message ?? fallback, status);
	}

	if (!payload?.ok || !("data" in payload)) {
		throw new ApiError("The server returned an invalid response.", status);
	}

	return payload.data as ResponseBody;
};

export const playerApiFetch = async <ResponseBody>(
	path: string,
	init: RequestInit = {},
) => {
	const headers = new Headers(init.headers);
	for (const [name, value] of Object.entries(playerApiHeaders())) headers.set(name, value);

	if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
		headers.set("content-type", "application/json");
	}

	let response: Response;

	try {
		response = await fetch(playerApiUrl(path), {
			...init,
			credentials: "omit",
			headers,
		});
	} catch {
		throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
	}

	return parsePlayerApiResponse<ResponseBody>(response.status, await response.text());
};
