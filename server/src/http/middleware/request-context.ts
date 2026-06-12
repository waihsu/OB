import { requestId } from "hono/request-id";

export const requestContextMiddleware = requestId({
	headerName: "x-request-id",
});
