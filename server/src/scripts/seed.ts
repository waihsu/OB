import { and, eq } from "drizzle-orm";
import { closeDatabase, db } from "../database/postgres";
import { account, user } from "../database/schema/auth";
import { profiles, wallets } from "../database/schema/domain";
import { createId } from "../lib/ids";
import { env } from "../config/env";
import { auth } from "../modules/auth/auth";
import { hashPassword } from "../modules/auth/password";
import type { ProfileStatus, UserRole } from "../modules/admin/types";

type SeedAccount = {
	email: string;
	emailVerified?: boolean;
	kind: "real_admin" | "demo_admin" | "demo_player";
	name: string;
	password?: string;
	profile?: {
		role: UserRole;
		status: ProfileStatus;
	};
	walletBalance?: number;
};

const readEnv = (key: string) => Bun.env[key] ?? process.env[key];
const nodeEnv = readEnv("NODE_ENV") ?? "development";
const isProduction = nodeEnv === "production";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const passwordFromEnv = (keys: string[], defaultPassword: string) => {
	for (const key of keys) {
		const value = readEnv(key)?.trim();

		if (value) {
			return value;
		}
	}

	return isProduction ? undefined : defaultPassword;
};

const positiveIntegerEnv = (key: string, fallback: number) => {
	const raw = readEnv(key)?.trim();

	if (!raw) {
		return fallback;
	}

	const value = Number.parseInt(raw, 10);

	if (!Number.isFinite(value) || value < 0) {
		throw new Error(`${key} must be a positive integer or zero`);
	}

	return value;
};

const seedAccounts: SeedAccount[] = [
	{
		email: normalizeEmail(
			readEnv("SEED_ADMIN_EMAIL") ?? readEnv("ADMIN_EMAIL") ?? "admin@example.com",
		),
		emailVerified: true,
		kind: "real_admin",
		name: readEnv("SEED_ADMIN_NAME") ?? readEnv("ADMIN_NAME") ?? "Admin",
		password: passwordFromEnv(
			["SEED_ADMIN_PASSWORD", "ADMIN_PASSWORD"],
			"admin1234",
		),
		profile: {
			role: "admin",
			status: "active",
		},
	},
	{
		email: normalizeEmail(
			readEnv("DEMO_ADMIN_EMAIL") ?? "demo.admin@mail.hsuwai.space",
		),
		emailVerified: true,
		kind: "demo_admin",
		name: readEnv("DEMO_ADMIN_NAME") ?? "Demo Admin",
		password: passwordFromEnv(["DEMO_ADMIN_PASSWORD"], "demoAdmin1234"),
		profile: {
			role: "viewer",
			status: "active",
		},
	},
	{
		email: normalizeEmail(
			readEnv("DEMO_PLAYER_EMAIL") ?? "demo.player@mail.hsuwai.space",
		),
		emailVerified: true,
		kind: "demo_player",
		name: readEnv("DEMO_PLAYER_NAME") ?? "Demo Player",
		password: passwordFromEnv(["DEMO_PLAYER_PASSWORD"], "demoPlayer1234"),
		profile: {
			role: "viewer",
			status: "active",
		},
		walletBalance: positiveIntegerEnv("DEMO_PLAYER_BALANCE", 100_000),
	},
];

const getUserByEmail = async (email: string) => {
	const [row] = await db.select().from(user).where(eq(user.email, email)).limit(1);
	return row;
};

const createAuthUser = async (input: SeedAccount) => {
	if (!input.password) {
		throw new Error(
			`${input.kind} (${input.email}) does not exist. Set a password env var before seeding production.`,
		);
	}

	const result = await auth.api.signUpEmail({
		body: {
			email: input.email,
			name: input.name,
			password: input.password,
		},
		headers: new Headers({
			origin: new URL(env.BETTER_AUTH_URL).origin,
		}),
	});

	return result.user;
};

const ensureCredentialPassword = async (userId: string, password?: string) => {
	if (!password) {
		return false;
	}

	const passwordHash = await hashPassword(password);
	const now = new Date();
	const updated = await db
		.update(account)
		.set({
			password: passwordHash,
			updatedAt: now,
		})
		.where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
		.returning({ id: account.id });

	if (updated.length > 0) {
		return true;
	}

	await db.insert(account).values({
		accountId: userId,
		createdAt: now,
		id: createId(),
		password: passwordHash,
		providerId: "credential",
		updatedAt: now,
		userId,
	});

	return true;
};

const ensureProfile = async (
	userId: string,
	profile: SeedAccount["profile"] | undefined,
) => {
	if (!profile) {
		await db
			.insert(profiles)
			.values({
				role: "viewer",
				status: "inactive",
				userId,
			})
			.onConflictDoUpdate({
				set: {
					role: "viewer",
					status: "inactive",
					updatedAt: new Date(),
				},
				target: profiles.userId,
			});
		return;
	}

	await db
		.insert(profiles)
		.values({
			role: profile.role,
			status: profile.status,
			userId,
		})
		.onConflictDoUpdate({
			set: {
				role: profile.role,
				status: profile.status,
				updatedAt: new Date(),
			},
			target: profiles.userId,
		});
};

const ensureWallet = async (userId: string, balance?: number) => {
	await db
		.insert(wallets)
		.values({
			balance: balance ?? 0,
			userId,
		})
		.onConflictDoUpdate({
			set:
				typeof balance === "number"
					? {
							balance,
							updatedAt: new Date(),
						}
					: {
							updatedAt: new Date(),
						},
			target: wallets.userId,
		});
};

const seedAccount = async (input: SeedAccount) => {
	const existing = await getUserByEmail(input.email);
	const authUser = existing ?? (await createAuthUser(input));
	const passwordUpdated = await ensureCredentialPassword(authUser.id, input.password);

	await db
		.update(user)
		.set({
			emailVerified: input.emailVerified ?? true,
			name: input.name,
			updatedAt: new Date(),
		})
		.where(eq(user.id, authUser.id));

	await ensureProfile(authUser.id, input.profile);
	await ensureWallet(authUser.id, input.walletBalance);

	return {
		email: input.email,
		kind: input.kind,
		passwordUpdated,
		profile: input.profile ?? { role: "viewer", status: "inactive" },
		userCreated: !existing,
		userId: authUser.id,
		walletBalance: input.walletBalance ?? 0,
	};
};

try {
	if (isProduction) {
		throw new Error(
			"Production demo seeding is disabled. Use `bun run bootstrap:admin` for the one approved administrator.",
		);
	}

	const databaseHost = new URL(env.DATABASE_URL).hostname;
	const localDatabaseHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

	if (!localDatabaseHosts.has(databaseHost)) {
		throw new Error(
			"Demo seeding is restricted to a local database. Remote databases must be populated through an approved migration or bootstrap procedure.",
		);
	}

	const results = [];

	for (const seed of seedAccounts) {
		results.push(await seedAccount(seed));
	}

	console.info(JSON.stringify({ accounts: results, nodeEnv }, null, 2));
} finally {
	await closeDatabase();
}
