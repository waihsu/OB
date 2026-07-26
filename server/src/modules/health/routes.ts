import type { Hono } from "hono";
import {
	getDatabasePoolStats,
	pingDatabase,
} from "../../database/postgres";
import { env } from "../../config/env";
import { forbidden } from "../../lib/errors";
import { logError } from "../../lib/logger";

const textEncoder = new TextEncoder();

const constantTimeEqual = (left: string, right: string) => {
	const leftBytes = textEncoder.encode(left);
	const rightBytes = textEncoder.encode(right);
	const maxLength = Math.max(leftBytes.length, rightBytes.length);
	let diff = leftBytes.length ^ rightBytes.length;

	for (let index = 0; index < maxLength; index += 1) {
		diff |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
	}

	return diff === 0;
};

const requireHealthAccess = (headers: Headers) => {
	if (!env.HEALTH_CHECK_TOKEN) {
		return;
	}

	if (!constantTimeEqual(headers.get("x-health-check-token") ?? "", env.HEALTH_CHECK_TOKEN)) {
		throw forbidden("Health check token is required");
	}
};

export const registerHealthRoutes = (app: Hono) => {
	app.get("/health", (c) => {
		return c.json({
			ok: true,
			service: env.APP_NAME,
			uptime: process.uptime(),
		});
	});

	app.get("/health/db", async (c) => {
		requireHealthAccess(c.req.raw.headers);

		try {
			await pingDatabase();

			return c.json({
				ok: true,
				database: {
					ok: true,
					pool: getDatabasePoolStats(),
				},
			});
		} catch (error) {
			logError("health.database_check_failed", error);

			return c.json(
				{
					ok: false,
				},
				503,
			);
		}
	});

	app.get("/health/ready", async (c) => {
		requireHealthAccess(c.req.raw.headers);

		try {
			await pingDatabase();

			return c.json({
				ok: true,
				service: env.APP_NAME,
				environment: env.NODE_ENV,
				uptime: process.uptime(),
				database: {
					ok: true,
					pool: getDatabasePoolStats(),
				},
			});
		} catch (error) {
			logError("health.readiness_check_failed", error);

			return c.json(
				{
					ok: false,
					service: env.APP_NAME,
					environment: env.NODE_ENV,
					uptime: process.uptime(),
					database: {
						ok: false,
						pool: getDatabasePoolStats(),
					},
				},
				503,
			);
		}
	});
};
