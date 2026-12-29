import { and, desc, eq, ilike, or } from "drizzle-orm";
import { env } from "../../config/env";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import { profiles, wallets } from "../../database/schema/domain";
import { notFound } from "../../lib/errors";
import { writeAuditLog } from "../audit/service";
import { auth } from "../auth/auth";
import { ensureWallet } from "../wallet/service";
import type { ProfileStatus, UserRole } from "./types";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

type ProfileListFilters = {
	limit?: number;
	offset?: number;
	role?: UserRole;
	search?: string;
	status?: ProfileStatus;
};

const profileConditions = (filters: ProfileListFilters) => [
	filters.role ? eq(profiles.role, filters.role) : undefined,
	filters.status ? eq(profiles.status, filters.status) : undefined,
	filters.search
		? or(
				ilike(user.email, `%${filters.search}%`),
				ilike(user.name, `%${filters.search}%`),
			)
		: undefined,
];

export const listProfiles = async (filters: ProfileListFilters = {}) => {
	const conditions = profileConditions(filters).filter(Boolean);

	return db
		.select({
			createdAt: profiles.createdAt,
			email: user.email,
			name: user.name,
			role: profiles.role,
			status: profiles.status,
			updatedAt: profiles.updatedAt,
			userId: profiles.userId,
			walletBalance: wallets.balance,
		})
		.from(profiles)
		.innerJoin(user, eq(user.id, profiles.userId))
		.leftJoin(wallets, eq(wallets.userId, profiles.userId))
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(profiles.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};

export const listUsers = async (filters: ProfileListFilters = {}) => {
	const conditions = profileConditions(filters).filter(Boolean);

	return db
		.select({
			createdAt: user.createdAt,
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			role: profiles.role,
			status: profiles.status,
			updatedAt: user.updatedAt,
			userId: user.id,
			walletBalance: wallets.balance,
		})
		.from(user)
		.leftJoin(profiles, eq(profiles.userId, user.id))
		.leftJoin(wallets, eq(wallets.userId, user.id))
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(user.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};

export const getUserById = async (userId: string) => {
	const [row] = await db
		.select({
			createdAt: user.createdAt,
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			role: profiles.role,
			status: profiles.status,
			updatedAt: user.updatedAt,
			userId: user.id,
			walletBalance: wallets.balance,
		})
		.from(user)
		.leftJoin(profiles, eq(profiles.userId, user.id))
		.leftJoin(wallets, eq(wallets.userId, user.id))
		.where(eq(user.id, userId))
		.limit(1);

	if (!row) {
		throw notFound("User not found");
	}

	return row;
};

export const verifyUserEmail = async (userId: string, meta: RequestMeta) => {
	const [existingUser] = await db
		.select({ emailVerified: user.emailVerified, id: user.id })
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	if (!existingUser) {
		throw notFound("User not found");
	}

	if (existingUser.emailVerified) {
		return { emailVerified: true, userId };
	}

	await db
		.update(user)
		.set({ emailVerified: true, updatedAt: new Date() })
		.where(eq(user.id, userId));

	await writeAuditLog({
		action: "user.email.verify",
		actorUserId: meta.actorUserId,
		entityId: userId,
		entityType: "user",
		ipAddress: meta.ipAddress,
		metadata: { emailVerified: true },
		userAgent: meta.userAgent,
	});

	return { emailVerified: true, userId };
};

export const getCurrentProfile = async (userId: string) => {
	const [profile] = await db
		.select({
			createdAt: profiles.createdAt,
			email: user.email,
			name: user.name,
			role: profiles.role,
			status: profiles.status,
			updatedAt: profiles.updatedAt,
			userId: profiles.userId,
			walletBalance: wallets.balance,
		})
		.from(profiles)
		.innerJoin(user, eq(user.id, profiles.userId))
		.leftJoin(wallets, eq(wallets.userId, profiles.userId))
		.where(eq(profiles.userId, userId))
		.limit(1);

	if (!profile) {
		throw notFound("Admin profile not found");
	}

	return profile;
};

export const upsertProfile = async (
	input: {
		role: UserRole;
		status: ProfileStatus;
		userId: string;
	},
	meta: RequestMeta,
) => {
	const [existingUser] = await db
		.select()
		.from(user)
		.where(eq(user.id, input.userId))
		.limit(1);

	if (!existingUser) {
		throw notFound("User not found");
	}

	const [profile] = await db
		.insert(profiles)
		.values({
			role: input.role,
			status: input.status,
			userId: input.userId,
		})
		.onConflictDoUpdate({
			set: {
				role: input.role,
				status: input.status,
				updatedAt: new Date(),
			},
			target: profiles.userId,
		})
		.returning();

	await writeAuditLog({
		action: "profile.upsert",
		actorUserId: meta.actorUserId,
		entityId: input.userId,
		entityType: "profile",
		ipAddress: meta.ipAddress,
		metadata: {
			role: input.role,
			status: input.status,
		},
		userAgent: meta.userAgent,
	});

	return profile;
};

export const createUser = async (
	input: {
		email: string;
		emailVerified?: boolean;
		name: string;
		password: string;
	},
	meta: RequestMeta,
) => {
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

	if (input.emailVerified) {
		await db
			.update(user)
			.set({ emailVerified: true, updatedAt: new Date() })
			.where(eq(user.id, result.user.id));
	}

	await ensureWallet(result.user.id);

	await writeAuditLog({
		action: "user.create",
		actorUserId: meta.actorUserId,
		entityId: result.user.id,
		entityType: "user",
		ipAddress: meta.ipAddress,
		metadata: {
			emailVerified: input.emailVerified ?? false,
			email: input.email,
			name: input.name,
		},
		userAgent: meta.userAgent,
	});

	return getUserById(result.user.id);
};
