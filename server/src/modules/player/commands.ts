import { and, eq, ne } from "drizzle-orm";
import { db } from "../../database/postgres";
import { account, session, user } from "../../database/schema/auth";
import { bets } from "../../database/schema/domain";
import { badRequest, conflict, notFound, unauthorized } from "../../lib/errors";
import { writeAuditLog } from "../audit/service";
import { hashPassword, verifyPassword } from "../auth/password";
import { cancelBet, placeBet, placeBets } from "../bet/service";
import {
	cancelWalletRequest,
	createWalletRequest,
} from "../wallet-request/commands";
import { getPlayerMe } from "./queries";
import type { PlayerRequestMeta } from "./types";

export const updatePlayerProfile = async (
	userId: string,
	input: { name: string },
	meta: Pick<PlayerRequestMeta, "ipAddress" | "userAgent"> = {},
) => {
	const name = input.name.trim();

	if (name.length < 2) {
		throw badRequest("Name must be at least 2 characters");
	}

	const [updatedUser] = await db
		.update(user)
		.set({ name, updatedAt: new Date() })
		.where(eq(user.id, userId))
		.returning({ id: user.id });

	if (!updatedUser) {
		throw notFound("Player not found");
	}

	await writeAuditLog({
		action: "player.profile.update",
		actorUserId: userId,
		entityId: userId,
		entityType: "player_account",
		ipAddress: meta.ipAddress,
		metadata: { fields: ["name"] },
		userAgent: meta.userAgent,
	});

	return getPlayerMe(userId);
};

export const changePlayerPassword = async (
	userId: string,
	input: { currentPassword: string; newPassword: string },
	meta: Pick<PlayerRequestMeta, "ipAddress" | "userAgent"> = {},
) => {
	if (input.newPassword.length < 8) {
		throw badRequest("New password must be at least 8 characters");
	}
	if (input.currentPassword === input.newPassword) {
		throw badRequest("New password must be different from the current password");
	}

	const [credentialAccount] = await db
		.select({ id: account.id, password: account.password })
		.from(account)
		.where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
		.limit(1);

	if (!credentialAccount?.password) {
		throw conflict("Password sign-in is not enabled for this account");
	}

	const isCurrentPasswordValid = await verifyPassword({
		hash: credentialAccount.password,
		password: input.currentPassword,
	});
	if (!isCurrentPasswordValid) {
		throw unauthorized("Current password is incorrect");
	}

	await db
		.update(account)
		.set({
			password: await hashPassword(input.newPassword),
			updatedAt: new Date(),
		})
		.where(eq(account.id, credentialAccount.id));

	await writeAuditLog({
		action: "player.password.change",
		actorUserId: userId,
		entityId: userId,
		entityType: "player_account",
		ipAddress: meta.ipAddress,
		userAgent: meta.userAgent,
	});

	return { changed: true };
};

export const revokeOtherPlayerSessions = async (
	userId: string,
	currentSessionId: string,
	meta: Pick<PlayerRequestMeta, "ipAddress" | "userAgent"> = {},
) => {
	const revokedSessions = await db
		.delete(session)
		.where(and(eq(session.userId, userId), ne(session.id, currentSessionId)))
		.returning({ id: session.id });

	await writeAuditLog({
		action: "player.sessions.revoke_other",
		actorUserId: userId,
		entityId: userId,
		entityType: "player_account",
		ipAddress: meta.ipAddress,
		metadata: { revokedCount: revokedSessions.length },
		userAgent: meta.userAgent,
	});

	return { revokedCount: revokedSessions.length };
};

export const placePlayerBet = async (
	input: { amount: number; drawId: string; idempotencyKey?: string; number: string },
	meta: PlayerRequestMeta,
) =>
	placeBet(
		{ ...input, userId: meta.userId },
		{
			actorUserId: meta.userId,
			ipAddress: meta.ipAddress,
			userAgent: meta.userAgent,
		},
	);

export const placePlayerBets = async (
	input: { amount: number; drawId: string; idempotencyKey?: string; numbers: string[] },
	meta: PlayerRequestMeta,
) =>
	placeBets(
		{ ...input, userId: meta.userId },
		{
			actorUserId: meta.userId,
			ipAddress: meta.ipAddress,
			userAgent: meta.userAgent,
		},
	);

export const cancelPlayerBet = async (betId: string, meta: PlayerRequestMeta) => {
	const [bet] = await db
		.select()
		.from(bets)
		.where(and(eq(bets.id, betId), eq(bets.userId, meta.userId)))
		.limit(1);

	if (!bet) {
		throw notFound("Bet not found");
	}

	return cancelBet(betId, {
		actorUserId: meta.userId,
		ipAddress: meta.ipAddress,
		userAgent: meta.userAgent,
	}, true);
};

export const createPlayerWalletRequest = async (
	input: { amount: number; note?: string; type: "deposit" | "withdrawal" },
	meta: PlayerRequestMeta,
) =>
	createWalletRequest(
		{ ...input, userId: meta.userId },
		{
			actorUserId: meta.userId,
			ipAddress: meta.ipAddress,
			userAgent: meta.userAgent,
		},
	);

export const cancelPlayerWalletRequest = async (
	requestId: string,
	meta: PlayerRequestMeta,
) =>
	cancelWalletRequest(requestId, {
		actorUserId: meta.userId,
		ipAddress: meta.ipAddress,
		userAgent: meta.userAgent,
	});
