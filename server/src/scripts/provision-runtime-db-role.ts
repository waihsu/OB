import { Client } from "pg";
import { env } from "../config/env";
import { getMaintenanceDatabaseUrl, readRuntimeEnv } from "./lib/pg-cli";

const localDatabaseHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const roleNamePattern = /^[a-z][a-z0-9_]{2,62}$/;

const quoteIdentifier = (value: string) => `"${value.replaceAll('"', '""')}"`;
const quoteLiteral = (value: string) => `'${value.replaceAll("'", "''")}'`;

const requireRuntimeEnv = (key: string) => {
	const value = readRuntimeEnv(key)?.trim();

	if (!value) {
		throw new Error(`Missing required environment variable: ${key}`);
	}

	return value;
};

const runtimeDeleteTables = ["session", "verification", "player_push_tokens"];

const main = async () => {
	const runtimeRole = requireRuntimeEnv("RUNTIME_DB_ROLE");
	const runtimePassword = requireRuntimeEnv("RUNTIME_DB_PASSWORD");
	const maintenanceDatabaseUrl = getMaintenanceDatabaseUrl(env.DATABASE_URL);
	const parsedDatabaseUrl = new URL(maintenanceDatabaseUrl);
	const databaseName = decodeURIComponent(parsedDatabaseUrl.pathname.replace(/^\/+/, ""));

	if (!roleNamePattern.test(runtimeRole)) {
		throw new Error(
			"RUNTIME_DB_ROLE must contain only lowercase letters, digits, and underscores, and begin with a letter.",
		);
	}

	if (!databaseName) {
		throw new Error("DATABASE_URL must include a database name.");
	}

	if (localDatabaseHosts.has(parsedDatabaseUrl.hostname)) {
		throw new Error("Runtime database roles are only provisioned for a remote database target.");
	}

	if (runtimePassword.length < 32) {
		throw new Error("RUNTIME_DB_PASSWORD must be at least 32 characters long.");
	}

	if (readRuntimeEnv("RUNTIME_DB_ROLE_APPLY") !== "1") {
		throw new Error(
			"Role provisioning changes database permissions. Set RUNTIME_DB_ROLE_APPLY=1 only after reviewing the target.",
		);
	}

	if (readRuntimeEnv("RUNTIME_DB_ROLE_CONFIRM") !== `${runtimeRole}@${databaseName}`) {
		throw new Error(
			"Set RUNTIME_DB_ROLE_CONFIRM to '<role>@<database>' to confirm the exact target without printing credentials.",
		);
	}

	const client = new Client({ connectionString: maintenanceDatabaseUrl });
	const quotedRole = quoteIdentifier(runtimeRole);
	const quotedDatabase = quoteIdentifier(databaseName);

	try {
		await client.connect();
		const currentUserResult = await client.query<{ current_user: string }>(
			"select current_user",
		);
		const databaseOwner = currentUserResult.rows[0]?.current_user;

		if (!databaseOwner) {
			throw new Error("Unable to determine the database owner role.");
		}

		const roleExists = await client.query<{ exists: boolean }>(
			"select exists(select 1 from pg_roles where rolname = $1) as exists",
			[runtimeRole],
		);

		await client.query("begin");

		if (roleExists.rows[0]?.exists) {
			await client.query(
				`alter role ${quotedRole} login password ${quoteLiteral(runtimePassword)} nosuperuser nocreatedb nocreaterole noreplication nobypassrls`,
			);
		} else {
			await client.query(
				`create role ${quotedRole} login password ${quoteLiteral(runtimePassword)} nosuperuser nocreatedb nocreaterole noreplication nobypassrls`,
			);
		}

		await client.query(`revoke all privileges on database ${quotedDatabase} from ${quotedRole}`);
		await client.query(`grant connect on database ${quotedDatabase} to ${quotedRole}`);
		await client.query(`revoke create on schema public from ${quotedRole}`);
		await client.query(`grant usage on schema public to ${quotedRole}`);
		await client.query(`revoke all privileges on all tables in schema public from ${quotedRole}`);
		await client.query(
			`grant select, insert, update on all tables in schema public to ${quotedRole}`,
		);
		await client.query(
			`grant delete on table ${runtimeDeleteTables
				.map((table) => `public.${quoteIdentifier(table)}`)
				.join(", ")} to ${quotedRole}`,
		);
		await client.query(
			`grant usage, select on all sequences in schema public to ${quotedRole}`,
		);
		await client.query(
			`alter default privileges for role ${quoteIdentifier(databaseOwner)} in schema public grant select, insert, update on tables to ${quotedRole}`,
		);
		await client.query(
			`alter default privileges for role ${quoteIdentifier(databaseOwner)} in schema public grant usage, select on sequences to ${quotedRole}`,
		);
		await client.query("commit");

		console.info(
			JSON.stringify(
				{
					database: databaseName,
					host: parsedDatabaseUrl.hostname,
					ok: true,
					runtimeRole,
				},
				null,
				2,
			),
		);
	} catch (error) {
		await client.query("rollback").catch(() => undefined);
		throw error;
	} finally {
		await client.end();
	}
};

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
