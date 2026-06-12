import { cors } from "hono/cors";
import { env } from "../../config/env";

export const corsMiddleware = cors({
	allowHeaders: [
		"Content-Type",
		"Authorization",
		"X-Uploadthing-Package",
		"X-Uploadthing-Version",
		"B3",
		"Traceparent",
		"Range",
	],
	allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
	credentials: true,
	maxAge: 600,
	origin: env.CORS_ORIGINS,
});
