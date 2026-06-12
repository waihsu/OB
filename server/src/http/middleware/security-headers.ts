import type { MiddlewareHandler } from "hono";
import { env } from "../../config/env";

const productionHeaders = {
	"Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
} as const;

const commonHeaders = {
	"Content-Security-Policy":
		"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
	"Cross-Origin-Opener-Policy": "same-origin",
	"Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
	"Referrer-Policy": "strict-origin-when-cross-origin",
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
} as const;

export const securityHeadersMiddleware: MiddlewareHandler = async (c, next) => {
	for (const [key, value] of Object.entries(commonHeaders)) {
		c.header(key, value);
	}

	if (env.NODE_ENV === "production") {
		for (const [key, value] of Object.entries(productionHeaders)) {
			c.header(key, value);
		}
	}

	await next();
};
