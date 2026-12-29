import { expect, test } from "bun:test";
import { integrationEnabled } from "./integration-env";

export { integrationEnabled } from "./integration-env";

export const expectRejectsWithMessage = async (
	action: Promise<unknown>,
	message: string,
) => {
	let caughtError: unknown;

	try {
		await action;
	} catch (error) {
		caughtError = error;
	}

	expect(caughtError).toBeInstanceOf(Error);
	expect((caughtError as Error).message).toContain(message);
};

export const loadIntegrationDb = async () => {
	const database = await import("../database/postgres");
	const authSchema = await import("../database/schema/auth");
	const domainSchema = await import("../database/schema/domain");

	return {
		...database,
		authSchema,
		domainSchema,
	};
};

const resetDatabase = async () => {
	const { pool } = await loadIntegrationDb();

	await pool.query(`
		truncate table
			audit_logs,
			daily_report_signoffs,
			ledger_entries,
			treasury_reconciliations,
			treasury_entries,
			treasury_accounts,
			wallet_requests,
			bets,
			draws,
			wallets,
			profiles,
			bet_limits,
			rate_limit_buckets,
			settings,
			support_chat_messages,
			support_chat_threads,
			idempotency_keys,
			account,
			session,
			verification,
			"user"
		restart identity cascade
	`);
};

export const integrationTest = integrationEnabled
	? (name: string, callback: () => unknown | Promise<unknown>) =>
			test(name, async () => {
				await resetDatabase();
				try {
					await callback();
				} finally {
					// Do not leave test identities or financial fixtures visible in a test DB.
					await resetDatabase();
				}
			})
	: test.skip;

export const createTestUser = async (
	id: string,
	email = `${id}@example.test`,
) => {
	const { authSchema, db } = await loadIntegrationDb();
	const now = new Date();

	await db.insert(authSchema.user).values({
		createdAt: now,
		email,
		emailVerified: true,
		id,
		name: id,
		updatedAt: now,
	});

	return {
		email,
		id,
	};
};
