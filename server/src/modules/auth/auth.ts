import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { env } from "../../config/env";
import { db } from "../../database/postgres";
import * as authSchema from "../../database/schema/auth";
import { ensureWallet } from "../wallet/service";
import { hashPassword, verifyPassword } from "./password";

const createScopedAuth = (input: { basePath: string; cookiePrefix: string }) =>
	betterAuth({
	appName: env.APP_NAME,
	basePath: input.basePath,
	baseURL: env.BETTER_AUTH_URL,
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: authSchema,
	}),
	databaseHooks: {
		user: {
			create: {
				after: async (createdUser) => {
					await ensureWallet(createdUser.id);
				},
			},
		},
	},
	emailAndPassword: {
		enabled: true,
		password: {
			hash: hashPassword,
			verify: verifyPassword,
		},
	},
	advanced: {
		cookiePrefix: input.cookiePrefix,
	},
	secret: env.BETTER_AUTH_SECRET,
	trustedOrigins: env.CORS_ORIGINS,
});

export const consoleAuth = createScopedAuth({
	basePath: "/api/console/auth",
	cookiePrefix: "ob-console",
});

export const playerAuth = createScopedAuth({
	basePath: "/api/player/auth",
	cookiePrefix: "ob-player",
});

export const auth = consoleAuth;

export type Auth = typeof auth;
