import { apiOrigin } from "./runtime";

type AuthErrorPayload = {
	code?: string;
	message?: string;
};

const authUrl = (path: string) => `${apiOrigin}/api/player/auth${path}`;

const authPost = async (path: string, body: Record<string, unknown>) => {
	let response: Response;

	try {
		response = await fetch(authUrl(path), {
			body: JSON.stringify(body),
			headers: { "content-type": "application/json" },
			method: "POST",
		});
	} catch {
		throw new Error("Cannot reach the server. Check your connection and try again.");
	}

	if (response.ok) return;

	const payload = await response.json().catch(() => null) as AuthErrorPayload | null;
	throw new Error(payload?.message ?? `Request failed (HTTP ${response.status}).`);
};

export const requestPlayerPasswordReset = (email: string) => authPost("/request-password-reset", {
	email,
	redirectTo: "ob://reset-password",
});

export const resetPlayerPassword = (input: { newPassword: string; token: string }) => authPost("/reset-password", input);

export const signUpPlayerWithEmail = (input: { email: string; name: string; password: string }) => authPost("/sign-up/email", {
	acceptTerms: true,
	callbackURL: "ob://verify-email?status=success",
	confirmAge: true,
	...input,
});

export const sendPlayerVerificationEmail = (email: string) => authPost("/send-verification-email", {
	callbackURL: "ob://verify-email?status=success",
	email,
});
