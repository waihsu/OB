import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import {
	supportChatMessages,
	supportChatThreads,
} from "../../database/schema/domain";
import { conflict, forbidden, notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import type { PaginationQuery } from "../../lib/validation";
import { writeAuditLog } from "../audit/service";
import { publishSupportChatEvent } from "./events";
import { sendPlayerPushNotification } from "../push/service";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

const normalizeBody = (body: string) => body.trim().replace(/\s+\n/g, "\n");

const findOpenPlayerThread = async (playerUserId: string) => {
	const [thread] = await db
		.select()
		.from(supportChatThreads)
		.where(
			and(
				eq(supportChatThreads.playerUserId, playerUserId),
				eq(supportChatThreads.status, "open"),
			),
		)
		.orderBy(desc(supportChatThreads.lastMessageAt))
		.limit(1);

	return thread;
};

const createPlayerThread = async (playerUserId: string) => {
	const [thread] = await db
		.insert(supportChatThreads)
		.values({
			id: createId(),
			playerUserId,
		})
		.returning();

	if (!thread) {
		throw conflict("Support chat could not be created");
	}

	return thread;
};

const listMessages = async (threadId: string, query: PaginationQuery = {}) =>
	db
		.select({
			body: supportChatMessages.body,
			createdAt: supportChatMessages.createdAt,
			id: supportChatMessages.id,
			senderKind: supportChatMessages.senderKind,
			senderName: user.name,
			senderUserId: supportChatMessages.senderUserId,
			threadId: supportChatMessages.threadId,
		})
		.from(supportChatMessages)
		.leftJoin(user, eq(user.id, supportChatMessages.senderUserId))
		.where(eq(supportChatMessages.threadId, threadId))
		.orderBy(asc(supportChatMessages.createdAt))
		.limit(query.limit ?? 100)
		.offset(query.offset ?? 0);

export const getPlayerSupportChat = async (
	playerUserId: string,
	query: PaginationQuery = {},
) => {
	const thread = await findOpenPlayerThread(playerUserId);

	if (!thread) {
		return {
			messages: [],
			thread: null,
		};
	}

	return {
		messages: await listMessages(thread.id, query),
		thread,
	};
};

export const sendPlayerSupportMessage = async (
	input: {
		body: string;
		playerUserId: string;
	},
	meta: RequestMeta,
) => {
	const body = normalizeBody(input.body);

	if (!body) {
		throw conflict("Message is required");
	}

	const result = await db.transaction(async (tx) => {
		const [existingThread] = await tx
			.select()
			.from(supportChatThreads)
			.where(
				and(
					eq(supportChatThreads.playerUserId, input.playerUserId),
					eq(supportChatThreads.status, "open"),
				),
			)
			.orderBy(desc(supportChatThreads.lastMessageAt))
			.limit(1);

		const thread =
			existingThread ??
			(
				await tx
					.insert(supportChatThreads)
					.values({
						id: createId(),
						playerUserId: input.playerUserId,
					})
					.returning()
			)[0];

		if (!thread) {
			throw conflict("Support chat could not be created");
		}

		const now = new Date();
		const [message] = await tx
			.insert(supportChatMessages)
			.values({
				body,
				id: createId(),
				senderKind: "player",
				senderUserId: input.playerUserId,
				threadId: thread.id,
			})
			.returning();

		if (!message) {
			throw conflict("Message could not be sent");
		}

		const [updatedThread] = await tx
			.update(supportChatThreads)
			.set({
				lastMessageAt: now,
				updatedAt: now,
			})
			.where(eq(supportChatThreads.id, thread.id))
			.returning();

		await writeAuditLog(
			{
				action: "support_chat.player_message",
				actorUserId: meta.actorUserId,
				entityId: thread.id,
				entityType: "support_chat_thread",
				ipAddress: meta.ipAddress,
				metadata: { messageId: message.id, playerUserId: input.playerUserId },
				userAgent: meta.userAgent,
			},
			tx,
		);

		return { message, thread: updatedThread ?? thread };
	});

	publishSupportChatEvent({
		playerUserId: result.thread.playerUserId,
		threadId: result.thread.id,
	});
	void sendPlayerPushNotification({ body: "Operations replied to your support conversation.", destination: "support", title: "New support reply", userId: result.thread.playerUserId });

	return result;
};

export const listSupportThreads = async (
	query: PaginationQuery & { status?: "closed" | "open"; userId?: string } = {},
) =>
	db
		.select({
			createdAt: supportChatThreads.createdAt,
			id: supportChatThreads.id,
			lastMessageAt: supportChatThreads.lastMessageAt,
			lastMessageBody: sql<string | null>`(
				select ${supportChatMessages.body}
				from ${supportChatMessages}
				where ${supportChatMessages.threadId} = ${supportChatThreads.id}
				order by ${supportChatMessages.createdAt} desc
				limit 1
			)`,
			playerEmail: user.email,
			playerName: user.name,
			playerUserId: supportChatThreads.playerUserId,
			status: supportChatThreads.status,
			subject: supportChatThreads.subject,
			updatedAt: supportChatThreads.updatedAt,
		})
		.from(supportChatThreads)
		.innerJoin(user, eq(user.id, supportChatThreads.playerUserId))
		.where(
			and(
				query.status ? eq(supportChatThreads.status, query.status) : undefined,
				query.userId ? eq(supportChatThreads.playerUserId, query.userId) : undefined,
			),
		)
		.orderBy(desc(supportChatThreads.lastMessageAt))
		.limit(query.limit ?? 50)
		.offset(query.offset ?? 0);

export const getSupportThread = async (threadId: string) => {
	const [thread] = await db
		.select({
			createdAt: supportChatThreads.createdAt,
			id: supportChatThreads.id,
			lastMessageAt: supportChatThreads.lastMessageAt,
			playerEmail: user.email,
			playerName: user.name,
			playerUserId: supportChatThreads.playerUserId,
			status: supportChatThreads.status,
			subject: supportChatThreads.subject,
			updatedAt: supportChatThreads.updatedAt,
		})
		.from(supportChatThreads)
		.innerJoin(user, eq(user.id, supportChatThreads.playerUserId))
		.where(eq(supportChatThreads.id, threadId))
		.limit(1);

	if (!thread) {
		throw notFound("Support chat was not found");
	}

	return {
		messages: await listMessages(thread.id),
		thread,
	};
};

export const sendAdminSupportMessage = async (
	threadId: string,
	input: { body: string },
	meta: RequestMeta,
) => {
	const body = normalizeBody(input.body);

	if (!body) {
		throw conflict("Message is required");
	}

	const result = await db.transaction(async (tx) => {
		const [thread] = await tx
			.select()
			.from(supportChatThreads)
			.where(eq(supportChatThreads.id, threadId))
			.limit(1);

		if (!thread) {
			throw notFound("Support chat was not found");
		}

		if (thread.status !== "open") {
			throw forbidden("Support chat is closed");
		}

		const now = new Date();
		const [message] = await tx
			.insert(supportChatMessages)
			.values({
				body,
				id: createId(),
				senderKind: "admin",
				senderUserId: meta.actorUserId,
				threadId,
			})
			.returning();

		if (!message) {
			throw conflict("Message could not be sent");
		}

		const [updatedThread] = await tx
			.update(supportChatThreads)
			.set({
				lastMessageAt: now,
				updatedAt: now,
			})
			.where(eq(supportChatThreads.id, threadId))
			.returning();

		await writeAuditLog(
			{
				action: "support_chat.admin_message",
				actorUserId: meta.actorUserId,
				entityId: threadId,
				entityType: "support_chat_thread",
				ipAddress: meta.ipAddress,
				metadata: { messageId: message.id, playerUserId: thread.playerUserId },
				userAgent: meta.userAgent,
			},
			tx,
		);

		return { message, thread: updatedThread ?? thread };
	});

	publishSupportChatEvent({
		playerUserId: result.thread.playerUserId,
		threadId: result.thread.id,
	});

	return result;
};

export const closeSupportThread = async (threadId: string, meta: RequestMeta) => {
	const now = new Date();
	const [thread] = await db
		.update(supportChatThreads)
		.set({
			closedAt: now,
			closedByUserId: meta.actorUserId,
			status: "closed",
			updatedAt: now,
		})
		.where(eq(supportChatThreads.id, threadId))
		.returning();

	if (!thread) {
		throw notFound("Support chat was not found");
	}

	await writeAuditLog({
		action: "support_chat.close",
		actorUserId: meta.actorUserId,
		entityId: thread.id,
		entityType: "support_chat_thread",
		ipAddress: meta.ipAddress,
		metadata: { playerUserId: thread.playerUserId },
		userAgent: meta.userAgent,
	});

	publishSupportChatEvent({
		playerUserId: thread.playerUserId,
		threadId: thread.id,
	});

	return thread;
};

export const reopenSupportThread = async (
	threadId: string,
	meta: RequestMeta,
) => {
	const result = await db.transaction(async (tx) => {
		const [thread] = await tx
			.select()
			.from(supportChatThreads)
			.where(eq(supportChatThreads.id, threadId))
			.limit(1);

		if (!thread) {
			throw notFound("Support chat was not found");
		}

		if (thread.status === "open") {
			throw conflict("Support chat is already open");
		}

		const [activeThread] = await tx
			.select({ id: supportChatThreads.id })
			.from(supportChatThreads)
			.where(
				and(
					eq(supportChatThreads.playerUserId, thread.playerUserId),
					eq(supportChatThreads.status, "open"),
				),
			)
			.limit(1);

		if (activeThread) {
			throw conflict("Player already has an open support chat");
		}

		const [reopenedThread] = await tx
			.update(supportChatThreads)
			.set({
				closedAt: null,
				closedByUserId: null,
				status: "open",
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(supportChatThreads.id, threadId),
					eq(supportChatThreads.status, "closed"),
				),
			)
			.returning();

		if (!reopenedThread) {
			throw conflict("Support chat status changed before it could be reopened");
		}

		await writeAuditLog(
			{
				action: "support_chat.reopen",
				actorUserId: meta.actorUserId,
				entityId: reopenedThread.id,
				entityType: "support_chat_thread",
				ipAddress: meta.ipAddress,
				metadata: { playerUserId: reopenedThread.playerUserId },
				userAgent: meta.userAgent,
			},
			tx,
		);

		return reopenedThread;
	});

	publishSupportChatEvent({
		playerUserId: result.playerUserId,
		threadId: result.id,
	});

	return result;
};
