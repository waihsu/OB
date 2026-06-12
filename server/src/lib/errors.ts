import { ZodError } from "zod";

export class AppError extends Error {
	constructor(
		public readonly status: number,
		public readonly code: string,
		message: string,
		public readonly details?: unknown,
	) {
		super(message);
	}
}

export const badRequest = (message: string, details?: unknown) =>
	new AppError(400, "BAD_REQUEST", message, details);

export const unauthorized = (message = "Authentication required") =>
	new AppError(401, "UNAUTHORIZED", message);

export const forbidden = (message = "You do not have access to this resource") =>
	new AppError(403, "FORBIDDEN", message);

export const notFound = (message = "Resource not found") =>
	new AppError(404, "NOT_FOUND", message);

export const conflict = (message: string, details?: unknown) =>
	new AppError(409, "CONFLICT", message, details);

export const tooManyRequests = (message = "Too many requests") =>
	new AppError(429, "TOO_MANY_REQUESTS", message);

export const insufficientFunds = (
	message = "Wallet balance is insufficient",
	details?: unknown,
) => new AppError(422, "INSUFFICIENT_FUNDS", message, details);

export const toAppError = (error: unknown) => {
	if (error instanceof AppError) {
		return error;
	}

	if (error instanceof ZodError) {
		return badRequest("Request validation failed", error.flatten());
	}

	return new AppError(500, "INTERNAL_SERVER_ERROR", "Internal server error");
};
