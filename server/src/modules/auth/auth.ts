import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { expo } from "@better-auth/expo";
import { env } from "../../config/env";
import { db } from "../../database/postgres";
import * as authSchema from "../../database/schema/auth";
import { ensureWallet } from "../wallet/service";
import { sendResetPasswordEmail, sendVerificationEmail } from "./email";
import { hashPassword, verifyPassword } from "./password";
import {
	enforceActiveSessionLimit,
	type SessionPolicyScope,
} from "./session-policy";

const createScopedAuth = (input: {
	autoSignIn: boolean;
	basePath: string;
	cookiePrefix: string;
	requireEmailVerification: boolean;
	sendVerificationOnSignUp: boolean;
	sessionPolicyScope: SessionPolicyScope;
	expoClient?: boolean;
	socialProviders?: {
		google?: {
			clientId: string;
			clientSecret: string;
		};
	};
}) =>
	betterAuth({
	appName: env.APP_NAME,
	basePath: input.basePath,
	baseURL: env.BETTER_AUTH_URL,
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: authSchema,
	}),
	databaseHooks: {
		session: {
			create: {
				after: async (createdSession, context) => {
					const headers = context?.headers;

					await enforceActiveSessionLimit({
						currentSessionId: createdSession.id,
						ipAddress: headers?.get("x-forwarded-for"),
						scope: input.sessionPolicyScope,
						userAgent: headers?.get("user-agent"),
						userId: createdSession.userId,
					});
				},
			},
		},
		user: {
			create: {
				after: async (createdUser) => {
					await ensureWallet(createdUser.id);
				},
			},
		},
	},
	emailAndPassword: {
		autoSignIn: input.autoSignIn,
		enabled: true,
		password: {
			hash: hashPassword,
			verify: verifyPassword,
		},
		requireEmailVerification: input.requireEmailVerification,
		resetPasswordTokenExpiresIn: 60 * 60,
		revokeSessionsOnPasswordReset: true,
		sendResetPassword: sendResetPasswordEmail,
	},
	emailVerification: {
		autoSignInAfterVerification: true,
		expiresIn: 60 * 60 * 24,
		sendOnSignIn: false,
		sendOnSignUp: input.sendVerificationOnSignUp,
		sendVerificationEmail,
	},
	plugins: input.expoClient ? [expo()] : undefined,
	socialProviders: input.socialProviders,
	advanced: {
		cookiePrefix: input.cookiePrefix,
		defaultCookieAttributes:
			env.NODE_ENV === "production"
				? {
					sameSite: "none",
					secure: true,
				}
				: {
					sameSite: "lax",
					secure: false,
				},
	},
	secret: env.BETTER_AUTH_SECRET,
	trustedOrigins: input.expoClient
		? [...env.CORS_ORIGINS, env.MOBILE_APP_SCHEME]
		: env.CORS_ORIGINS,
});

export const consoleAuth = createScopedAuth({
	autoSignIn: true,
	basePath: "/api/console/auth",
	cookiePrefix: "ob-console",
	requireEmailVerification: false,
	sendVerificationOnSignUp: false,
	sessionPolicyScope: "console",
});

export const playerAuth = createScopedAuth({
	autoSignIn: false,
	basePath: "/api/player/auth",
	cookiePrefix: "ob-player",
	requireEmailVerification: true,
	sendVerificationOnSignUp: true,
	sessionPolicyScope: "player",
	expoClient: true,
	socialProviders:
		env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
			? {
					google: {
						clientId: env.GOOGLE_CLIENT_ID,
						clientSecret: env.GOOGLE_CLIENT_SECRET,
					},
				}
			: undefined,
});

export const auth = consoleAuth;

export type Auth = typeof auth;
