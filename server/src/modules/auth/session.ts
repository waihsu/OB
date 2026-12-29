import { consoleAuth, playerAuth } from "./auth";

export type AuthScope = {
	cookiePrefix: string;
};

const splitCookies = (cookieHeader: string | null) => {
	if (!cookieHeader) {
		return new Map<string, string>();
	}

	return new Map(
		cookieHeader
			.split(";")
			.map((cookie) => cookie.trim())
			.filter(Boolean)
			.map((cookie) => {
				const separatorIndex = cookie.indexOf("=");
				if (separatorIndex === -1) {
					return [cookie, ""] as const;
				}

				const name = cookie.slice(0, separatorIndex);
				const value = cookie.slice(separatorIndex + 1);

				return [name, decodeURIComponent(value)] as const;
			}),
	);
};

const getSessionCookieNames = (cookiePrefix: string) => [
	`__Secure-${cookiePrefix}.session_token`,
	`${cookiePrefix}.session_token`,
];

const getTokenFromHeaders = (headers: Headers, scope: AuthScope) => {
	const cookies = splitCookies(headers.get("cookie"));
	const tokenValue = getSessionCookieNames(scope.cookiePrefix)
		.map((name) => cookies.get(name))
		.find((value): value is string => Boolean(value));

	if (!tokenValue) {
		return null;
	}

	return tokenValue.split(".")[0]?.trim() || null;
};

const getScopedAuth = (scope: AuthScope) =>
	scope.cookiePrefix === consoleAuthScope.cookiePrefix ? consoleAuth : playerAuth;

export const getSessionFromHeaders = async (
	headers: Headers,
	scope: AuthScope,
) => {
	const token = getTokenFromHeaders(headers, scope);

	if (!token) {
		return null;
	}

	return getScopedAuth(scope).api.getSession({
		headers,
		query: {
			disableCookieCache: true,
			disableRefresh: true,
		},
	});
};

export const consoleAuthScope = {
	cookiePrefix: "ob-console",
} as const;

export const playerAuthScope = {
	cookiePrefix: "ob-player",
} as const;
