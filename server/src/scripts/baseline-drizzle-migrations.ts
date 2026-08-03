import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Client } from "pg";
import { env } from "../config/env";
import { getMaintenanceDatabaseUrl } from "./lib/pg-cli";

type Journal = {
	entries: Array<{ tag: string; when: number }>;
};

const requiredTables = [
	"account", "audit_logs", "bet_limits", "bet_number_limits", "bets",
	"daily_report_signoffs", "draws", "idempotency_keys", "ledger_entries",
	"player_push_tokens", "profiles", "rate_limit_buckets", "session", "settings",
	"support_chat_messages", "support_chat_threads", "treasury_accounts", "treasury_entries",
	"treasury_reconciliations", "user", "verification", "wallet_proof_uploads",
	"wallet_requests", "wallets",
] as const;

const requiredColumns = [
	["bet_limits", "game_type"],
	["bet_number_limits", "is_blocked"],
	["draws", "game_type"],
	["wallet_requests", "payment_account_id"],
	["wallet_requests", "payment_proof_url"],
	["wallet_requests", "payment_reference"],
	["wallet_requests", "sender_account_name"],
	["wallet_requests", "sender_phone"],
] as const;

const migrationsDirectory = resolve(import.meta.dir, "../../drizzle");

const migrationRows = async () => {
	const journal = JSON.parse(
		await readFile(resolve(migrationsDirectory, "meta", "_journal.json"), "utf8"),
	) as Journal;

	return Promise.all(journal.entries.map(async ({ tag, when }) => {
		const source = await readFile(resolve(migrationsDirectory, `${tag}.sql`), "utf8");
		return {
			createdAt: when,
			hash: createHash("sha256").update(source).digest("hex"),
		};
	}));
};

const main = async () => {
	const client = new Client({
		connectionString: getMaintenanceDatabaseUrl(env.DATABASE_URL),
	});
	await client.connect();

	try {
		const migrations = await migrationRows();
		await client.query("BEGIN");

		try {
			await client.query('LOCK TABLE "__drizzle_migrations" IN ACCESS EXCLUSIVE MODE');
			const migrationHistory = (await client.query<{ count: string }>(
				'SELECT count(*)::text AS count FROM "__drizzle_migrations"',
			)).rows[0];

			if (!migrationHistory || Number(migrationHistory.count) !== 0) {
				throw new Error("Migration history is not empty. Refusing to baseline it.");
			}

			const existingTables = new Set((await client.query<{ tablename: string }>(
				"SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
			)).rows.map(({ tablename }) => tablename));
			const missingTables = requiredTables.filter((table) => !existingTables.has(table));
			if (missingTables.length > 0) throw new Error(`Schema is incomplete; missing tables: ${missingTables.join(", ")}`);

			const existingColumns = new Set((await client.query<{ table_name: string; column_name: string }>(
				"SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'",
			)).rows.map(({ table_name, column_name }) => `${table_name}.${column_name}`));
			const missingColumns = requiredColumns
				.map(([table, column]) => `${table}.${column}`)
				.filter((column) => !existingColumns.has(column));
			if (missingColumns.length > 0) throw new Error(`Schema is incomplete; missing columns: ${missingColumns.join(", ")}`);

			for (const migration of migrations) {
				await client.query(
					'INSERT INTO "__drizzle_migrations" (hash, created_at) VALUES ($1, $2)',
					[migration.hash, migration.createdAt],
				);
			}

			await client.query("COMMIT");
			console.log(JSON.stringify({ baselinedMigrations: migrations.length, ok: true }));
		} catch (error) {
			await client.query("ROLLBACK");
			throw error;
		}
	} finally {
		await client.end();
	}
};

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
