const DEFAULT_API_URL = "https://ob-api.hsuwai.workers.dev";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;

const toApiOrigin = (value: string) => {
	let url: URL;

	try {
		url = new URL(value);
	} catch {
		throw new Error("EXPO_PUBLIC_API_URL must be an absolute http(s) URL.");
	}

	if (url.protocol !== "https:" && url.protocol !== "http:") {
		throw new Error("EXPO_PUBLIC_API_URL must use http or https.");
	}

	return url.origin;
};

export const apiOrigin = toApiOrigin(configuredApiUrl);
export const playerAuthBaseUrl = `${apiOrigin}/api/player/auth`;
