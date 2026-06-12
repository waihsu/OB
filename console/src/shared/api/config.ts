const configuredServerUrl = import.meta.env.VITE_SERVER_URL?.trim();

if (import.meta.env.PROD && !configuredServerUrl) {
	throw new Error("VITE_SERVER_URL must be configured for production builds.");
}

export const API_BASE_URL =
	configuredServerUrl?.replace(/\/$/, "") ?? "http://localhost:3000";
