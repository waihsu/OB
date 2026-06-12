import { sql } from "drizzle-orm";
import { db } from "../../database/postgres";

export type AuthScope = {
	cookiePrefix: string;
};

type SessionQueryRow = {
	sessionCreatedAt: Date | string;
	sessionExpiresAt: Date | string;
	sessionId: string;
	sessionIpAddress: null | string;
	sessionToken: string;
	sessionUpdatedAt: Date | string;
	sessionUserAgent: null | string;
	sessionUserId: string;
	userCreatedAt: Date | string;
	userEmail: string;
	userEmailVerified: boolean;
	userId: string;
	userImage: null | string;
	userName: string;
	userUpdatedAt: Date | string;
};

const toJsonDate = (value: Date | string) =>
	value instanceof Date ? value.toISOString() : value;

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

export const getSessionFromHeaders = async (
	headers: Headers,
	scope: AuthScope,
) => {
	const token = getTokenFromHeaders(headers, scope);

	if (!token) {
		return null;
	}

	const result = (await db.execute(sql`
		select
			s.id as "sessionId",
			s.expires_at as "sessionExpiresAt",
			s.token as "sessionToken",
			s.created_at as "sessionCreatedAt",
			s.updated_at as "sessionUpdatedAt",
			s.ip_address as "sessionIpAddress",
			s.user_agent as "sessionUserAgent",
			s.user_id as "sessionUserId",
			u.id as "userId",
			u.name as "userName",
			u.email as "userEmail",
			u.email_verified as "userEmailVerified",
			u.image as "userImage",
			u.created_at as "userCreatedAt",
			u.updated_at as "userUpdatedAt"
		from "session" s
		inner join "user" u on u.id = s.user_id
		where s.token = ${token} and s.expires_at > now()
		limit 1
	`)) as { rows?: SessionQueryRow[] };

	const row = result.rows?.[0];

	if (!row) {
		return null;
	}

	return {
		session: {
			createdAt: toJsonDate(row.sessionCreatedAt),
			expiresAt: toJsonDate(row.sessionExpiresAt),
			id: row.sessionId,
			ipAddress: row.sessionIpAddress,
			token: row.sessionToken,
			updatedAt: toJsonDate(row.sessionUpdatedAt),
			userAgent: row.sessionUserAgent,
			userId: row.sessionUserId,
		},
		user: {
			createdAt: toJsonDate(row.userCreatedAt),
			email: row.userEmail,
			emailVerified: row.userEmailVerified,
			id: row.userId,
			image: row.userImage,
			name: row.userName,
			updatedAt: toJsonDate(row.userUpdatedAt),
		},
	};
};

export const consoleAuthScope = {
	cookiePrefix: "ob-console",
} as const;

export const playerAuthScope = {
	cookiePrefix: "ob-player",
} as const;
