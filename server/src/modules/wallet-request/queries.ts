import { and, desc, eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import { walletRequests } from "../../database/schema/domain";
import type { WalletRequestListFilters } from "./types";

export const listWalletRequests = async (filters: WalletRequestListFilters) => {
	const conditions = [
		filters.userId ? eq(walletRequests.userId, filters.userId) : undefined,
		filters.status ? eq(walletRequests.status, filters.status) : undefined,
		filters.type ? eq(walletRequests.type, filters.type) : undefined,
		filters.paymentReference
			? eq(walletRequests.paymentReference, filters.paymentReference)
			: undefined,
	].filter(Boolean);

	return db
		.select({
			amount: walletRequests.amount,
			createdAt: walletRequests.createdAt,
			id: walletRequests.id,
			note: walletRequests.note,
			paymentAccountId: walletRequests.paymentAccountId,
			paymentAccountName: walletRequests.paymentAccountName,
			paymentMethod: walletRequests.paymentMethod,
			paymentPhone: walletRequests.paymentPhone,
			paymentProofUrl: walletRequests.paymentProofUrl,
			paymentReference: walletRequests.paymentReference,
			reviewNote: walletRequests.reviewNote,
			reviewedAt: walletRequests.reviewedAt,
			reviewedByUserId: walletRequests.reviewedByUserId,
			senderAccountName: walletRequests.senderAccountName,
			senderPhone: walletRequests.senderPhone,
			status: walletRequests.status,
			type: walletRequests.type,
			updatedAt: walletRequests.updatedAt,
			userEmail: user.email,
			userId: walletRequests.userId,
			userName: user.name,
		})
		.from(walletRequests)
		.innerJoin(user, eq(user.id, walletRequests.userId))
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(walletRequests.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};

export const listPlayerWalletRequests = async (
	userId: string,
	filters: { limit?: number; offset?: number } = {},
) => {
	return db
		.select()
		.from(walletRequests)
		.where(eq(walletRequests.userId, userId))
		.orderBy(desc(walletRequests.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};
