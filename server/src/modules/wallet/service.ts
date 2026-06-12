import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { ledgerEntries, wallets } from "../../database/schema/domain";
import { conflict, insufficientFunds } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { publishPlayerResources } from "../player/events";
import { writeAuditLog } from "../audit/service";

type WalletAdjustment = {
	actorUserId: string;
	amount: number;
	idempotencyKey?: string;
	ipAddress?: string | null;
	note?: string;
	type: "credit" | "debit";
	userAgent?: string | null;
	userId: string;
};

export const ensureWallet = async (userId: string) => {
	await db
		.insert(wallets)
		.values({
			userId,
		})
		.onConflictDoNothing();
};

export const adjustWallet = async (input: WalletAdjustment) => {
	await ensureWallet(input.userId);

	const delta = input.type === "credit" ? input.amount : -input.amount;
	const ledgerType =
		input.type === "credit" ? "manual_credit" : "manual_debit";
	const referenceId = input.idempotencyKey?.trim() || createId();

	const result = await db.transaction(async (tx) => {
		const [existingLedgerEntry] = await tx
			.select()
			.from(ledgerEntries)
			.where(
				and(
					eq(ledgerEntries.userId, input.userId),
					eq(ledgerEntries.type, ledgerType),
					eq(ledgerEntries.referenceType, "manual_adjustment"),
					eq(ledgerEntries.referenceId, referenceId),
				),
			)
			.limit(1);

		if (existingLedgerEntry) {
			const [wallet] = await tx
				.select()
				.from(wallets)
				.where(eq(wallets.userId, input.userId))
				.limit(1);

			if (!wallet) {
				throw conflict("Wallet adjustment could not be recovered");
			}

			return {
				idempotent: true,
				ledgerEntry: existingLedgerEntry,
				wallet,
			};
		}

		const [updatedWallet] = await tx
			.update(wallets)
			.set({
				balance: sql`${wallets.balance} + ${delta}`,
				updatedAt: new Date(),
			})
			.where(
				input.type === "debit"
					? sql`${wallets.userId} = ${input.userId} and ${wallets.balance} >= ${input.amount}`
					: eq(wallets.userId, input.userId),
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
				createdByUserId: input.actorUserId,
				id: createId(),
				note: input.note,
				referenceId,
				referenceType: "manual_adjustment",
				type: ledgerType,
				userId: input.userId,
			})
			.returning();

		if (!ledgerEntry) {
			throw conflict("Wallet adjustment could not be recorded");
		}

		await writeAuditLog(
			{
				action: `wallet.${input.type}`,
				actorUserId: input.actorUserId,
				entityId: input.userId,
				entityType: "wallet",
				ipAddress: input.ipAddress,
				metadata: {
					amount: input.amount,
					balanceAfter: updatedWallet.balance,
					idempotencyKey: input.idempotencyKey,
					note: input.note,
				},
				userAgent: input.userAgent,
			},
			tx,
		);

		return {
			idempotent: false,
			ledgerEntry,
			wallet: updatedWallet,
		};
	});

	if (!result.idempotent) {
		publishPlayerResources(["ledger", "me"], { userId: input.userId });
	}

	return result;
};

export const listLedgerEntries = async (filters: {
	limit?: number;
	offset?: number;
	referenceId?: string;
	referenceType?: string;
	type?:
		| "manual_credit"
		| "manual_debit"
		| "bet_debit"
		| "bet_refund"
		| "settlement_credit";
	userId?: string;
}) => {
	const conditions = [
		filters.userId ? eq(ledgerEntries.userId, filters.userId) : undefined,
		filters.type ? eq(ledgerEntries.type, filters.type) : undefined,
		filters.referenceType
			? eq(ledgerEntries.referenceType, filters.referenceType)
			: undefined,
		filters.referenceId
			? eq(ledgerEntries.referenceId, filters.referenceId)
			: undefined,
	].filter(Boolean);

	return db
		.select()
		.from(ledgerEntries)
		.where(conditions.length ? and(...conditions) : undefined)
		.orderBy(desc(ledgerEntries.createdAt))
		.limit(filters.limit ?? 100)
		.offset(filters.offset ?? 0);
};
