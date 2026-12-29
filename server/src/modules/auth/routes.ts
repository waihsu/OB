import type { Context, Hono } from "hono";
import { auth, consoleAuth, playerAuth } from "./auth";
import {
	type AuthScope,
	consoleAuthScope,
	getSessionFromHeaders,
	playerAuthScope,
} from "./session";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type ScopedAuth = typeof consoleAuth;
type SignupEmailPayload = {
	callbackURL?: string;
	email: string;
	name: string;
	password: string;
};
type SigninEmailPayload = {
	callbackURL?: string;
	email: string;
	password: string;
	rememberMe?: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const readJsonBody = async (request: Request) => {
	let payload: unknown;

	try {
		payload = await request.clone().json();
	} catch {
		return {
			message: "Request body must be valid JSON.",
			payload: null,
		};
	}

	if (!isRecord(payload)) {
		return {
			message: "Request body must be an object.",
			payload: null,
		};
	}

	return {
		message: null,
		payload,
	};
};

const getSignupEmailValidationError = (
	payload: Record<string, unknown>,
	scope: AuthScope,
) => {
	const name = payload.name;
	const email = payload.email;
	const password = payload.password;

	if (typeof name !== "string" || name.trim().length === 0) {
		return "Name is required.";
	}

	if (typeof email !== "string" || !emailPattern.test(email.trim())) {
		return "Invalid email.";
	}

	if (typeof password !== "string" || password.length < 8) {
		return "Password must be at least 8 characters.";
	}

	if (scope.cookiePrefix === playerAuthScope.cookiePrefix) {
		if (payload.confirmAge !== true) {
			return "You must confirm that you meet the age requirement.";
		}

		if (payload.acceptTerms !== true) {
			return "You must accept the Terms of Service and Privacy Policy.";
		}
	}

	if (
		payload.callbackURL !== undefined &&
		typeof payload.callbackURL !== "string"
	) {
		return "Invalid callback URL.";
	}

	return null;
};

const getSigninEmailValidationError = (payload: Record<string, unknown>) => {
	const email = payload.email;
	const password = payload.password;

	if (typeof email !== "string" || !emailPattern.test(email.trim())) {
		return "Invalid email.";
	}

	if (typeof password !== "string" || password.length === 0) {
		return "Password is required.";
	}

	if (
		payload.callbackURL !== undefined &&
		typeof payload.callbackURL !== "string"
	) {
		return "Invalid callback URL.";
	}

	return null;
};

const toSignupEmailPayload = (
	payload: Record<string, unknown>,
): SignupEmailPayload => ({
	callbackURL:
		typeof payload.callbackURL === "string" ? payload.callbackURL : undefined,
	email: (payload.email as string).trim(),
	name: (payload.name as string).trim(),
	password: payload.password as string,
});

const toSigninEmailPayload = (
	payload: Record<string, unknown>,
): SigninEmailPayload => ({
	callbackURL:
		typeof payload.callbackURL === "string" ? payload.callbackURL : undefined,
	email: (payload.email as string).trim(),
	password: payload.password as string,
	rememberMe:
		typeof payload.rememberMe === "boolean" ? payload.rememberMe : undefined,
});

const handleSignupEmail = async (
	c: Context,
	scope: AuthScope,
	scopedAuth: ScopedAuth,
) => {
	const { message, payload } = await readJsonBody(c.req.raw);

	if (message || !payload) {
		return c.json({ code: "INVALID_SIGNUP_PAYLOAD", message }, 400);
	}

	const validationMessage = getSignupEmailValidationError(payload, scope);

	if (validationMessage) {
		return c.json(
			{ code: "INVALID_SIGNUP_PAYLOAD", message: validationMessage },
			400,
		);
	}

	const body = toSignupEmailPayload(payload);

	return scopedAuth.api.signUpEmail({
		asResponse: true,
		body,
		headers: c.req.raw.headers,
	});
};

const handleSigninEmail = async (c: Context, scopedAuth: ScopedAuth) => {
	const { message, payload } = await readJsonBody(c.req.raw);

	if (message || !payload) {
		return c.json({ code: "INVALID_SIGNIN_PAYLOAD", message }, 400);
	}

	const validationMessage = getSigninEmailValidationError(payload);

	if (validationMessage) {
		return c.json(
			{ code: "INVALID_SIGNIN_PAYLOAD", message: validationMessage },
			400,
		);
	}

	const body = toSigninEmailPayload(payload);

	return scopedAuth.api.signInEmail({
		asResponse: true,
		body,
		headers: c.req.raw.headers,
	});
};

const handleGetSession = async (c: Context, scope: AuthScope) => {
	const session = await getSessionFromHeaders(c.req.raw.headers, scope);

	if (!session) {
		return c.json(null);
	}

	return c.json({
		session: {
			expiresAt: session.session.expiresAt,
			id: session.session.id,
		},
		user: {
			email: session.user.email,
			emailVerified: session.user.emailVerified,
			id: session.user.id,
			name: session.user.name,
		},
	});
};

const handleAuthRequest = async (
	c: Context,
	scope: AuthScope,
	scopedAuth: ScopedAuth,
	handler: (request: Request) => Promise<Response>,
) => {
	if (c.req.method === "POST" && c.req.path.endsWith("/sign-up/email")) {
		return handleSignupEmail(c, scope, scopedAuth);
	}

	if (c.req.method === "POST" && c.req.path.endsWith("/sign-in/email")) {
		return handleSigninEmail(c, scopedAuth);
	}

	if (c.req.method === "GET" && c.req.path.endsWith("/get-session")) {
		return handleGetSession(c, scope);
	}

	return handler(c.req.raw);
};

export const registerAuthRoutes = (app: Hono) => {
	app.on(["GET", "POST"], "/api/console/auth/*", (c) =>
		handleAuthRequest(c, consoleAuthScope, consoleAuth, consoleAuth.handler),
	);
	app.on(["GET", "POST"], "/api/player/auth/*", (c) =>
		handleAuthRequest(c, playerAuthScope, playerAuth, playerAuth.handler),
	);
	app.on(["GET", "POST"], "/api/auth/*", (c) =>
		handleAuthRequest(c, consoleAuthScope, auth, auth.handler),
	);
};
