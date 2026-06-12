import type { ErrorHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { toAppError } from "../lib/errors";
import { fail } from "./response";

export const errorHandler: ErrorHandler = (error, c) => {
	const appError = toAppError(error);

	if (appError.status >= 500) {
		console.error("Unhandled request error", {
			error,
			requestId: c.get("requestId"),
		});
	}

	return fail(
		c,
		appError.status as ContentfulStatusCode,
		appError.code,
		appError.message,
		appError.details,
	);
};
