import { desc, eq, sql } from "drizzle-orm";
import { db } from "../../database/postgres";
import { treasuryAccounts, treasuryEntries, treasuryReconciliations } from "../../database/schema/domain";
import { conflict, notFound } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { writeAuditLog } from "../audit/service";
import { getPaymentAccounts } from "../payment-account/service";

const ensureTreasuryAccounts = async () => {
	await db.insert(treasuryAccounts).values({ id: "cash-default", label: "Cash", type: "cash" }).onConflictDoNothing();
	const paymentAccounts = await getPaymentAccounts();
	for (const account of paymentAccounts.accounts) {
		await db.insert(treasuryAccounts).values({
			id: `payment-${account.id}`,
			label: account.label || (account.method === "kpay" ? "KPay" : "WavePay"),
			paymentAccountId: account.id,
			type: account.method,
		}).onConflictDoNothing();
	}
};

export const listTreasuryAccounts = async () => {
	await ensureTreasuryAccounts();
	return db.select().from(treasuryAccounts).orderBy(treasuryAccounts.label);
};

export const listTreasuryEntries = (accountId?: string, limit = 100, offset = 0) =>
	db.select().from(treasuryEntries).where(accountId ? eq(treasuryEntries.accountId, accountId) : undefined).orderBy(desc(treasuryEntries.createdAt)).limit(limit).offset(offset);

export const listTreasuryReconciliations = (accountId?: string, limit = 100, offset = 0) =>
	db.select()
		.from(treasuryReconciliations)
		.where(accountId ? eq(treasuryReconciliations.accountId, accountId) : undefined)
		.orderBy(desc(treasuryReconciliations.recordedAt))
		.limit(limit)
		.offset(offset);

export const postTreasuryEntry = async (input: {
	accountId: string; amount: number; note?: string; type: "owner_capital" | "expense" | "adjustment"; actorUserId: string;
}) => db.transaction(async (tx) => {
	const [account] = await tx.select().from(treasuryAccounts).where(eq(treasuryAccounts.id, input.accountId)).limit(1);
	if (!account || !account.isActive) throw notFound("Active treasury account not found");
	const [updated] = await tx.update(treasuryAccounts).set({ balance: sql`${treasuryAccounts.balance} + ${input.amount}`, updatedAt: new Date() }).where(eq(treasuryAccounts.id, input.accountId)).returning();
	if (!updated) throw conflict("Treasury account could not be updated");
	const [entry] = await tx.insert(treasuryEntries).values({ accountId: account.id, amount: input.amount, balanceAfter: updated.balance, createdByUserId: input.actorUserId, id: createId(), note: input.note, referenceId: createId(), referenceType: "manual_treasury", type: input.type }).returning();
	await writeAuditLog({ action: `treasury.${input.type}`, actorUserId: input.actorUserId, entityId: entry?.id ?? account.id, entityType: "treasury_entry", metadata: { accountId: account.id, amount: input.amount, note: input.note } }, tx);
	return { account: updated, entry };
});

export const reconcileTreasuryAccount = async (input: { accountId: string; statementBalance: number; note?: string; actorUserId: string }) => {
	const [account] = await db.select().from(treasuryAccounts).where(eq(treasuryAccounts.id, input.accountId)).limit(1);
	if (!account) throw notFound("Treasury account not found");
	const discrepancy = input.statementBalance - account.balance;
	const [row] = await db.insert(treasuryReconciliations).values({ accountId: account.id, discrepancy, id: createId(), note: input.note, recordedByUserId: input.actorUserId, statementBalance: input.statementBalance, systemBalance: account.balance }).returning();
	await writeAuditLog({ action: "treasury.reconcile", actorUserId: input.actorUserId, entityId: row?.id ?? account.id, entityType: "treasury_reconciliation", metadata: { accountId: account.id, discrepancy, statementBalance: input.statementBalance, systemBalance: account.balance, note: input.note } });
	return row;
};
