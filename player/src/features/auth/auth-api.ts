import { API_BASE_URL } from "@/shared/api/config";

type AuthApiErrorPayload = {
	code?: string;
	message?: string;
};

const authRequest = async (
	path: string,
	body: Record<string, unknown>,
): Promise<void> => {
	const response = await fetch(`${API_BASE_URL}/api/player/auth${path}`, {
		body: JSON.stringify(body),
		credentials: "include",
		headers: {
			"Content-Type": "application/json",
		},
		method: "POST",
	});

	if (response.ok) {
		return;
	}

	const payload = (await response.json().catch(() => null)) as
		| AuthApiErrorPayload
		| null;

	throw new Error(payload?.message ?? response.statusText);
};

export const getEmailVerificationCallbackUrl = () =>
	`${window.location.origin}/verify-email?status=success`;

export const getAuthCallbackUrl = (redirect?: string) => {
	const fallbackPath = redirect?.startsWith("/") ? redirect : "/";

	return `${window.location.origin}${fallbackPath}`;
};

export const signUpWithEmail = async (input: {
	acceptTerms: boolean;
	callbackURL: string;
	confirmAge: boolean;
	email: string;
	name: string;
	password: string;
}) => {
	await authRequest("/sign-up/email", input);
};

export const requestPasswordReset = async (email: string) => {
	await authRequest("/request-password-reset", {
		email,
		redirectTo: `${window.location.origin}/reset-password`,
	});
};

export const resetPassword = async (input: {
	newPassword: string;
	token: string;
}) => {
	await authRequest("/reset-password", input);
};

export const sendVerificationEmail = async (email: string) => {
	await authRequest("/send-verification-email", {
		callbackURL: getEmailVerificationCallbackUrl(),
		email,
	});
};
