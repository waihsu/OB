import { and, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import {
	ledgerEntries,
	treasuryAccounts,
	treasuryEntries,
	walletProofUploads,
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
import { sendPlayerPushNotification } from "../push/service";
import { writeAuditLog } from "../audit/service";
import { getPaymentAccounts } from "../payment-account/service";
import { normalizeMyanmarPhone } from "shared";
import { walletRequestAuditMetadata } from "./audit-metadata";
import { isDuplicatePaymentReferenceError } from "./duplicate-reference";
import { getWalletTransactionLimits } from "./limits";
import type {
	CreateWalletRequestInput,
	RequestMeta,
	ReviewWalletRequestInput,
} from "./types";

const PAYMENT_REFERENCE_LAST6_PATTERN = /^\d{6}$/;

const getYangonDayWindow = (date: Date) => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		day: "2-digit",
		month: "2-digit",
		timeZone: "Asia/Yangon",
		year: "numeric",
	}).formatToParts(date);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((item) => item.type === type)?.value ?? "0";
	const startAt = new Date(
		Date.UTC(Number(part("year")), Number(part("month")) - 1, Number(part("day"))) -
			(6 * 60 + 30) * 60_000,
	);

	return { endAt: new Date(startAt.getTime() + 24 * 60 * 60_000), startAt };
};

const normalizeOptional = (value: string | undefined) => {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
};

export const createWalletRequest = async (
	input: CreateWalletRequestInput,
	meta: RequestMeta,
) => {
	const paymentMethod = input.paymentMethod ?? "cash";
	const senderAccountName = normalizeOptional(input.senderAccountName);
	const senderPhoneInput = normalizeOptional(input.senderPhone);
	let senderPhone: string | undefined;
	const paymentReference = normalizeOptional(input.paymentReference);
	const paymentProofKey = normalizeOptional(input.paymentProofKey);
	const note = normalizeOptional(input.note);
	const walletLimits = await getWalletTransactionLimits();
	const minimumAmount = input.type === "deposit"
		? walletLimits.depositMin
		: walletLimits.withdrawalMin;
	const maximumAmount = input.type === "deposit"
		? walletLimits.depositMax
		: walletLimits.withdrawalMax;
	if (input.amount < minimumAmount) {
		throw conflict(`Minimum ${input.type} amount is ${minimumAmount}`, {
			maximum: maximumAmount,
			minimum: minimumAmount,
		});
	}
	if (input.amount > maximumAmount) {
		throw conflict(`Maximum ${input.type} amount is ${maximumAmount}`, {
			maximum: maximumAmount,
			minimum: minimumAmount,
		});
	}
	let paymentAccountId: string | undefined;
	let paymentAccountName: string | undefined;
	let paymentPhone: string | undefined;

	if (paymentMethod !== "cash") {
		const accounts = await getPaymentAccounts();
		// A deposit must use the exact account the player sent money to. For a
		// withdrawal, the player only chooses how they want to receive money;
		// the enabled operator account is assigned by the system. This keeps an
		// internal treasury-account choice out of the player-facing form while
		// still recording the account that will be debited on approval.
		const account = input.type === "deposit"
			? accounts.accounts.find(
				(item) =>
					item.id === input.paymentAccountId && item.method === paymentMethod,
			)
			: accounts.accounts.find(
				(item) =>
					item.method === paymentMethod &&
					item.enabled &&
					Boolean(item.phone) &&
					Boolean(item.accountName),
			);

		if (!account || !account.enabled || !account.phone || !account.accountName) {
			throw conflict(`${paymentMethod} payment account is not available`);
		}

		paymentAccountName = account.accountName;
		paymentAccountId = account.id;
		paymentPhone = account.phone;

		// For deposits we require sender details, transaction id and proof.
		if (input.type === "deposit") {
			if (!senderAccountName) {
				throw conflict("Sender account name is required");
			}

			if (!senderPhoneInput) {
				throw conflict("Sender phone is required");
			}
			senderPhone = normalizeMyanmarPhone(senderPhoneInput);
			if (!senderPhone) throw conflict("Enter a valid Myanmar mobile number");

			if (!paymentReference) {
				throw conflict("Transaction ID last 6 digits are required");
			}

			if (!PAYMENT_REFERENCE_LAST6_PATTERN.test(paymentReference)) {
				throw conflict("Transaction ID last 6 digits must be exactly 6 numbers");
			}

			if (!paymentProofKey) {
				throw conflict("Screenshot proof is required");
			}

		}

		// For withdrawals we only require recipient name + phone (re-using sender fields),
		// but not a transaction id or proof.
		if (input.type === "withdrawal") {
			if (!senderAccountName) {
				throw conflict("Recipient account name is required");
			}

			if (!senderPhoneInput) {
				throw conflict("Recipient phone is required");
			}
			senderPhone = normalizeMyanmarPhone(senderPhoneInput);
			if (!senderPhone) throw conflict("Enter a valid Myanmar mobile number");
		}
	}

	const normalizedRequest = {
		amount: input.amount,
		note,
		paymentAccountId: paymentMethod === "cash" ? undefined : paymentAccountId,
		paymentAccountName,
		paymentMethod,
		paymentPhone,
		paymentProofUrl: undefined,
		paymentReference: paymentMethod === "cash" ? undefined : paymentReference,
		senderAccountName: paymentMethod === "cash" ? undefined : senderAccountName,
		senderPhone: paymentMethod === "cash" ? undefined : senderPhone,
		type: input.type,
		userId: input.userId,
	};
	const idempotencyScope = "player.wallet_request.create";
	const requestHash = await createRequestHash({ ...normalizedRequest, paymentProofKey });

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

			await tx.execute(
				sql`select pg_advisory_xact_lock(hashtext('wallet-request-daily'), hashtext(${input.userId}))`,
			);
			const { endAt, startAt } = getYangonDayWindow(new Date());
			const [dailyTotal] = await tx
				.select({ amount: sql<string>`coalesce(sum(${walletRequests.amount}), 0)::text` })
				.from(walletRequests)
				.where(
					and(
						eq(walletRequests.userId, input.userId),
						eq(walletRequests.type, input.type),
						inArray(walletRequests.status, ["pending", "approved"]),
						gte(walletRequests.createdAt, startAt),
						lt(walletRequests.createdAt, endAt),
					),
				);
			const dailyAmount = Number(dailyTotal?.amount ?? 0);
			const dailyMaximum = input.type === "deposit"
				? walletLimits.depositDailyMax
				: walletLimits.withdrawalDailyMax;
			if (dailyAmount + input.amount > dailyMaximum) {
				throw conflict(
					`Daily ${input.type} limit exceeded`,
					{
						limit: dailyMaximum,
						remaining: Math.max(0, dailyMaximum - dailyAmount),
						requested: input.amount,
					},
				);
			}

			const [proof] = input.type === "deposit" && paymentMethod !== "cash"
				? await tx
					.select()
					.from(walletProofUploads)
					.where(
						and(
							eq(walletProofUploads.key, paymentProofKey ?? ""),
							eq(walletProofUploads.userId, input.userId),
							isNull(walletProofUploads.consumedAt),
						),
					)
					.limit(1)
				: [undefined];

			if (input.type === "deposit" && paymentMethod !== "cash" && !proof) {
				throw conflict("Screenshot proof must be uploaded from this account");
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

			const [pendingWithdrawals] = await tx
				.select({
					amount: sql<string>`coalesce(sum(${walletRequests.amount}), 0)::text`,
				})
				.from(walletRequests)
				.where(
					and(
						eq(walletRequests.userId, input.userId),
						eq(walletRequests.type, "withdrawal"),
						eq(walletRequests.status, "pending"),
					),
				);
			const alreadyReserved = Number(pendingWithdrawals?.amount ?? 0);
			if (alreadyReserved + input.amount > wallet.balance) {
				throw insufficientFunds(
					"Wallet balance is already reserved by pending withdrawal requests",
					{
						available: Math.max(0, wallet.balance - alreadyReserved),
						pending: alreadyReserved,
						requested: input.amount,
					},
				);
			}
			}

			if (input.type === "deposit" && paymentMethod !== "cash") {
				const [duplicateRequest] = await tx
					.select({
						id: walletRequests.id,
					})
					.from(walletRequests)
					.where(
						and(
							eq(walletRequests.type, "deposit"),
							inArray(walletRequests.status, ["pending", "approved"]),
							eq(walletRequests.paymentMethod, paymentMethod),
							eq(walletRequests.paymentAccountId, input.paymentAccountId ?? ""),
							eq(walletRequests.amount, input.amount),
							eq(walletRequests.senderPhone, senderPhone ?? ""),
							eq(walletRequests.paymentReference, paymentReference ?? ""),
						),
					)
					.limit(1);

				if (duplicateRequest) {
					throw conflict("This deposit proof has already been submitted");
				}
			}

			const [request] = await tx
				.insert(walletRequests)
				.values({
					...normalizedRequest,
					id: createId(),
					paymentProofUrl: proof?.url,
				})
				.returning();

			if (!request) {
				throw conflict("Wallet request could not be created");
			}

			if (proof) {
				const [consumedProof] = await tx
					.update(walletProofUploads)
					.set({ consumedAt: new Date(), consumedByRequestId: request.id })
					.where(and(eq(walletProofUploads.key, proof.key), isNull(walletProofUploads.consumedAt)))
					.returning({ key: walletProofUploads.key });
				if (!consumedProof) throw conflict("Screenshot proof has already been used");
			}

			await writeAuditLog(
				{
					action: "wallet_request.create",
					actorUserId: meta.actorUserId,
					entityId: request.id,
					entityType: "wallet_request",
					ipAddress: meta.ipAddress,
					metadata: walletRequestAuditMetadata(request),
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
				throw conflict("This deposit proof has already been submitted");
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
				metadata: walletRequestAuditMetadata(cancelled),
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
	input: ReviewWalletRequestInput,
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
						...walletRequestAuditMetadata(existing),
						reviewNote: input.reviewNote,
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
		const paymentAccountId = existing.paymentAccountId;
		if (existing.paymentMethod !== "cash" && !paymentAccountId) {
			throw conflict("Wallet request has no payment account");
		}
		const treasuryAccountId = paymentAccountId
			? `payment-${paymentAccountId}`
			: "cash-default";
		await tx
			.insert(treasuryAccounts)
			.values({
				id: treasuryAccountId,
				label:
					existing.paymentMethod === "cash"
						? "Cash"
						: existing.paymentAccountName ?? existing.paymentMethod.toUpperCase(),
				paymentAccountId: paymentAccountId ?? null,
				type: existing.paymentMethod === "cash" ? "cash" : existing.paymentMethod,
			})
			.onConflictDoNothing();
		const [treasuryAccount] = await tx
			.select()
			.from(treasuryAccounts)
			.where(
				existing.paymentMethod === "cash"
					? and(eq(treasuryAccounts.type, "cash"), eq(treasuryAccounts.isActive, true))
					: and(eq(treasuryAccounts.paymentAccountId, paymentAccountId!), eq(treasuryAccounts.isActive, true)),
			)
			.limit(1);

		if (!treasuryAccount) throw conflict("Treasury account is inactive");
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

		const [updatedTreasury] = await tx
			.update(treasuryAccounts)
			.set({ balance: sql`${treasuryAccounts.balance} + ${delta}`, updatedAt: new Date() })
			.where(eq(treasuryAccounts.id, treasuryAccount.id))
			.returning();

		if (!updatedTreasury) {
			throw conflict("Treasury account could not be updated");
		}

		await tx.insert(treasuryEntries).values({
			accountId: treasuryAccount.id,
			amount: delta,
			balanceAfter: updatedTreasury.balance,
			createdByUserId: meta.actorUserId,
			id: createId(),
			note: input.reviewNote ?? existing.note,
			referenceId: existing.id,
			referenceType: "wallet_request",
			type: existing.type === "deposit" ? "player_deposit" : "player_withdrawal",
		});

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
					...walletRequestAuditMetadata(existing),
					reviewNote: input.reviewNote,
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

	void sendPlayerPushNotification({
		body: input.decision === "approve" ? "Your wallet request was approved." : "Your wallet request was not approved. Open Wallet for details.",
		destination: "wallet",
		title: input.decision === "approve" ? "Wallet request approved" : "Wallet request update",
		userId: result.request.userId,
	});

	return result;
};
