import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export const ok = <T>(
	c: Context,
	data: T,
	status: ContentfulStatusCode = 200,
) =>
	c.json(
		{
			data,
			ok: true,
			requestId: c.get("requestId"),
		},
		status,
	);

export const fail = (
	c: Context,
	status: ContentfulStatusCode,
	code: string,
	message: string,
	details?: unknown,
) =>
	c.json(
		{
			error: {
				code,
				details,
				message,
			},
			ok: false,
			requestId: c.get("requestId"),
		},
		status,
	);
