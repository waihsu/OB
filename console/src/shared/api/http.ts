import { API_BASE_URL } from "./config";

export type ApiEnvelope<T> = {
	data: T;
	ok: true;
	requestId?: string;
};

export type ApiErrorEnvelope = {
	error: {
		code: string;
		details?: unknown;
		message: string;
	};
	ok: false;
	requestId?: string;
};

export class ApiError extends Error {
	code: string;
	details?: unknown;
	requestId?: string;
	status: number;

	constructor(input: {
		code: string;
		details?: unknown;
		message: string;
		requestId?: string;
		status: number;
	}) {
		super(input.message);
		this.name = "ApiError";
		this.code = input.code;
		this.details = input.details;
		this.requestId = input.requestId;
		this.status = input.status;
	}
}

export const api = async <T>(
	path: string,
	init: RequestInit = {},
): Promise<T> => {
	const response = await fetch(`${API_BASE_URL}${path}`, {
		credentials: "include",
		...init,
		headers: {
			"Content-Type": "application/json",
			...init.headers,
		},
	});

	const payload = (await response.json().catch(() => null)) as
		| ApiEnvelope<T>
		| ApiErrorEnvelope
		| null;

	if (!response.ok || !payload?.ok) {
		const errorPayload = payload && "error" in payload ? payload : null;

		throw new ApiError({
			code: errorPayload?.error.code ?? "HTTP_ERROR",
			details: errorPayload?.error.details,
			message: errorPayload?.error.message ?? response.statusText,
			requestId: errorPayload?.requestId,
			status: response.status,
		});
	}

	return payload.data;
};
