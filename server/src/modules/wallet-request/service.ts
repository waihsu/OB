import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { user } from "../../database/schema/auth";
import {
	ledgerEntries,
	walletRequests,
	wallets,
} from "../../database/schema/domain";
import { conflict, insufficientFunds, notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import {
	createRequestHash,
	findIdempotentResponse,
	saveIdempotentResponse,
} from "../idempotency/service";
import { publishPlayerResources } from "../player/events";
import { writeAuditLog } from "../audit/service";
import { getPaymentAccounts } from "../payment-account/service";
import { ensureWallet } from "../wallet/service";

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

const isDuplicatePaymentReferenceError = (error: unknown) =>
	typeof error === "object" &&
	error !== null &&
	"code" in error &&
	error.code === "23505" &&
	"constraint" in error &&
	error.constraint === "wallet_requests_unique_payment_reference_idx";

export const createWalletRequest = async (
	input: {
		amount: number;
		idempotencyKey?: string;
		note?: string;
		paymentAccountId?: string;
		paymentAccountName?: string;
		paymentMethod?: "cash" | "kpay" | "wavepay";
		paymentPhone?: string;
		paymentProofUrl?: string;
		paymentReference?: string;
		senderAccountName?: string;
		senderPhone?: string;
		type: "deposit" | "withdrawal";
		userId: string;
	},
	meta: RequestMeta,
) => {
	const paymentMethod = input.paymentMethod ?? "cash";
	let paymentAccountName: string | undefined;
	let paymentPhone: string | undefined;

	if (paymentMethod !== "cash") {
		const accounts = await getPaymentAccounts();
		const account = accounts.accounts.find(
			(item) =>
				item.id === input.paymentAccountId && item.method === paymentMethod,
		);

		if (!account || !account.enabled || !account.phone || !account.accountName) {
			throw conflict(`${paymentMethod} payment account is not available`);
		}

		paymentAccountName = account.accountName;
		paymentPhone = account.phone;

		if (!input.senderAccountName?.trim()) {
			throw conflict("Sender account name is required");
		}

		if (!input.senderPhone?.trim()) {
			throw conflict("Sender phone is required");
		}

		if (!input.paymentReference?.trim()) {
			throw conflict("Transaction ID is required");
		}

		if (!input.paymentProofUrl?.trim()) {
			throw conflict("Screenshot proof is required");
		}

		const [duplicateRequest] = await db
			.select({
				id: walletRequests.id,
			})
			.from(walletRequests)
			.where(
				and(
					eq(walletRequests.paymentMethod, paymentMethod),
					eq(walletRequests.paymentReference, input.paymentReference.trim()),
				),
			)
			.limit(1);

		if (duplicateRequest) {
			throw conflict("Transaction ID has already been submitted");
		}
	}

	const normalizedRequest = {
		amount: input.amount,
		note: input.note,
		paymentAccountId: paymentMethod === "cash" ? undefined : input.paymentAccountId,
		paymentAccountName,
		paymentMethod,
		paymentPhone,
		paymentProofUrl:
			paymentMethod === "cash" ? undefined : input.paymentProofUrl?.trim(),
		paymentReference:
			paymentMethod === "cash" ? undefined : input.paymentReference?.trim(),
		senderAccountName:
			paymentMethod === "cash" ? undefined : input.senderAccountName?.trim(),
		senderPhone: paymentMethod === "cash" ? undefined : input.senderPhone?.trim(),
		type: input.type,
		userId: input.userId,
	};
	const idempotencyScope = "player.wallet_request.create";
	const requestHash = await createRequestHash(normalizedRequest);

	const result = await db
		.transaction(async (tx) => {
			const idempotentResponse = await findIdempotentResponse<
				typeof walletRequests.$inferSelect
			>(tx, {
				key: input.idempotencyKey,
				requestHash,
				scope: idempotencyScope,
				userId: input.userId,
			});

			if (idempotentResponse) {
				return {
					idempotent: true,
					request: idempotentResponse,
				};
			}

			await tx
				.insert(wallets)
				.values({
					userId: input.userId,
				})
				.onConflictDoNothing();

			if (input.type === "withdrawal") {
				const [wallet] = await tx
					.select()
					.from(wallets)
					.where(eq(wallets.userId, input.userId))
					.limit(1);

				if (!wallet || wallet.balance < input.amount) {
					throw insufficientFunds();
				}
			}

			if (paymentMethod !== "cash") {
				const [duplicateRequest] = await tx
					.select({
						id: walletRequests.id,
					})
					.from(walletRequests)
					.where(
						and(
							eq(walletRequests.paymentMethod, paymentMethod),
							eq(walletRequests.paymentReference, input.paymentReference?.trim() ?? ""),
						),
					)
					.limit(1);

				if (duplicateRequest) {
					throw conflict("Transaction ID has already been submitted");
				}
			}

			const [request] = await tx
				.insert(walletRequests)
				.values({
					...normalizedRequest,
					id: createId(),
				})
				.returning();

			if (!request) {
				throw conflict("Wallet request could not be created");
			}

			await writeAuditLog(
				{
					action: "wallet_request.create",
					actorUserId: meta.actorUserId,
					entityId: request.id,
					entityType: "wallet_request",
					ipAddress: meta.ipAddress,
					metadata: {
						amount: request.amount,
						paymentAccountId: request.paymentAccountId,
						paymentAccountName: request.paymentAccountName,
						paymentMethod: request.paymentMethod,
						paymentPhone: request.paymentPhone,
						paymentProofUrl: request.paymentProofUrl,
						paymentReference: request.paymentReference,
						senderAccountName: request.senderAccountName,
						senderPhone: request.senderPhone,
						type: request.type,
						userId: request.userId,
					},
					userAgent: meta.userAgent,
				},
				tx,
			);

			await saveIdempotentResponse(tx, {
				key: input.idempotencyKey,
				requestHash,
				responseBody: request,
				scope: idempotencyScope,
				userId: input.userId,
			});

			return {
				idempotent: false,
				request,
			};
		})
		.catch((error: unknown) => {
			if (isDuplicatePaymentReferenceError(error)) {
				throw conflict("Transaction ID has already been submitted");
			}

			throw error;
		});

	if (!result.idempotent) {
		publishPlayerResources(["walletRequests"], { userId: input.userId });
	}

	return {
		...result.request,
		idempotent: result.idempotent,
	};
};

export const listWalletRequests = async (filters: {
	limit?: number;
	offset?: number;
	paymentReference?: string;
	status?: "pending" | "approved" | "rejected" | "cancelled";
	type?: "deposit" | "withdrawal";
	userId?: string;
}) => {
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

export const cancelWalletRequest = async (
	requestId: string,
	meta: RequestMeta,
) => {
	const request = await db.transaction(async (tx) => {
		const [cancelled] = await tx
			.update(walletRequests)
			.set({
				status: "cancelled",
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(walletRequests.id, requestId),
					eq(walletRequests.userId, meta.actorUserId),
					eq(walletRequests.status, "pending"),
				),
			)
			.returning();

		if (!cancelled) {
			const [existing] = await tx
				.select()
				.from(walletRequests)
				.where(
					and(
						eq(walletRequests.id, requestId),
						eq(walletRequests.userId, meta.actorUserId),
					),
				)
				.limit(1);

			if (!existing) {
				throw notFound("Wallet request not found");
			}

			throw conflict("Only pending wallet requests can be cancelled");
		}

		await writeAuditLog(
			{
				action: "wallet_request.cancel",
				actorUserId: meta.actorUserId,
				entityId: requestId,
				entityType: "wallet_request",
				ipAddress: meta.ipAddress,
				metadata: {
					amount: cancelled.amount,
					paymentAccountId: cancelled.paymentAccountId,
					paymentAccountName: cancelled.paymentAccountName,
					paymentMethod: cancelled.paymentMethod,
					paymentPhone: cancelled.paymentPhone,
					paymentProofUrl: cancelled.paymentProofUrl,
					paymentReference: cancelled.paymentReference,
					senderAccountName: cancelled.senderAccountName,
					senderPhone: cancelled.senderPhone,
					type: cancelled.type,
				},
				userAgent: meta.userAgent,
			},
			tx,
		);

		return cancelled;
	});

	publishPlayerResources(["walletRequests"], { userId: meta.actorUserId });

	return request;
};

export const reviewWalletRequest = async (
	requestId: string,
	input: {
		decision: "approve" | "reject";
		reviewNote?: string;
	},
	meta: RequestMeta,
) => {
	const result = await db.transaction(async (tx) => {
		const [existing] = await tx
			.select()
			.from(walletRequests)
			.where(eq(walletRequests.id, requestId))
			.limit(1);

		if (!existing) {
			throw notFound("Wallet request not found");
		}

		await tx
			.insert(wallets)
			.values({
				userId: existing.userId,
			})
			.onConflictDoNothing();

		if (input.decision === "reject") {
			const [request] = await tx
				.update(walletRequests)
				.set({
					reviewNote: input.reviewNote,
					reviewedAt: new Date(),
					reviewedByUserId: meta.actorUserId,
					status: "rejected",
					updatedAt: new Date(),
				})
				.where(
					and(
						eq(walletRequests.id, requestId),
						eq(walletRequests.status, "pending"),
					),
				)
				.returning();

			if (!request) {
				throw conflict("Only pending wallet requests can be reviewed");
			}

			await writeAuditLog(
				{
					action: "wallet_request.reject",
					actorUserId: meta.actorUserId,
					entityId: requestId,
					entityType: "wallet_request",
					ipAddress: meta.ipAddress,
					metadata: {
						amount: existing.amount,
						paymentAccountId: existing.paymentAccountId,
						paymentAccountName: existing.paymentAccountName,
						paymentMethod: existing.paymentMethod,
						paymentPhone: existing.paymentPhone,
						paymentProofUrl: existing.paymentProofUrl,
						paymentReference: existing.paymentReference,
						reviewNote: input.reviewNote,
						senderAccountName: existing.senderAccountName,
						senderPhone: existing.senderPhone,
						type: existing.type,
						userId: existing.userId,
					},
					userAgent: meta.userAgent,
				},
				tx,
			);

			return {
				request,
			};
		}

		const delta = existing.type === "deposit" ? existing.amount : -existing.amount;
		const ledgerType =
			existing.type === "deposit" ? "manual_credit" : "manual_debit";
		const [request] = await tx
			.update(walletRequests)
			.set({
				reviewNote: input.reviewNote,
				reviewedAt: new Date(),
				reviewedByUserId: meta.actorUserId,
				status: "approved",
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(walletRequests.id, requestId),
					eq(walletRequests.status, "pending"),
				),
			)
			.returning();

		if (!request) {
			throw conflict("Only pending wallet requests can be reviewed");
		}

		const [updatedWallet] = await tx
			.update(wallets)
			.set({
				balance: sql`${wallets.balance} + ${delta}`,
				updatedAt: new Date(),
			})
			.where(
				existing.type === "withdrawal"
					? sql`${wallets.userId} = ${existing.userId} and ${wallets.balance} >= ${existing.amount}`
					: eq(wallets.userId, existing.userId),
			)
			.returning();

		if (!updatedWallet) {
			throw insufficientFunds();
		}

		const [ledgerEntry] = await tx
			.insert(ledgerEntries)
			.values({
				amount: delta,
				balanceAfter: updatedWallet.balance,
				createdByUserId: meta.actorUserId,
				id: createId(),
				note: input.reviewNote ?? existing.note,
				referenceId: existing.id,
				referenceType: "wallet_request",
				type: ledgerType,
				userId: existing.userId,
			})
			.returning();

		if (!ledgerEntry) {
			throw conflict("Wallet request approval could not be recorded");
		}

		await writeAuditLog(
			{
				action: "wallet_request.approve",
				actorUserId: meta.actorUserId,
				entityId: requestId,
				entityType: "wallet_request",
				ipAddress: meta.ipAddress,
				metadata: {
					amount: existing.amount,
					paymentAccountId: existing.paymentAccountId,
					paymentAccountName: existing.paymentAccountName,
					paymentMethod: existing.paymentMethod,
					paymentPhone: existing.paymentPhone,
					paymentProofUrl: existing.paymentProofUrl,
					paymentReference: existing.paymentReference,
					reviewNote: input.reviewNote,
					senderAccountName: existing.senderAccountName,
					senderPhone: existing.senderPhone,
					type: existing.type,
					userId: existing.userId,
				},
				userAgent: meta.userAgent,
			},
			tx,
		);

		return {
			ledgerEntry,
			request,
			wallet: updatedWallet,
		};
	});

	if (!result.request) {
		throw conflict("Wallet request review could not be recorded");
	}

	publishPlayerResources(["walletRequests"], { userId: result.request.userId });

	if (input.decision === "approve") {
		publishPlayerResources(["ledger", "me"], { userId: result.request.userId });
	}

	return result;
};
