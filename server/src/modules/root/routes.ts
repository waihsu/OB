import type { Hono } from "hono";
import { env } from "../../config/env";

export const registerRootRoutes = (app: Hono) => {
	app.get("/", (c) => {
		return c.json({
			ok: true,
			service: env.APP_NAME,
		});
	});
};
