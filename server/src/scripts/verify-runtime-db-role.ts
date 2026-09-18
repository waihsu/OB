import { Client } from "pg";
import { env } from "../config/env";
import { getMaintenanceDatabaseUrl, readRuntimeEnv } from "./lib/pg-cli";

const allowedDeleteTables = new Set([
	"session",
	"verification",
	"player_push_tokens",
	"rate_limit_buckets",
]);
const excludedTables = new Set(["__drizzle_migrations"]);

type PrivilegeRow = {
	canDelete: boolean;
	canInsert: boolean;
	canSelect: boolean;
	canUpdate: boolean;
	tableName: string;
};

const main = async () => {
	const runtimeRole = readRuntimeEnv("DATABASE_RUNTIME_ROLE")?.trim();

	if (!runtimeRole) {
		throw new Error("DATABASE_RUNTIME_ROLE is required.");
	}

	const client = new Client({
		connectionString: getMaintenanceDatabaseUrl(env.DATABASE_URL),
	});

	try {
		await client.connect();
		const rolePrivilegeResult = await client.query<{
				canConnect: boolean;
				canCreateSchema: boolean;
				roleExists: boolean;
			}>(
			`select
					exists(select 1 from pg_roles where rolname = $1) as "roleExists",
					has_database_privilege($1, current_database(), 'connect') as "canConnect",
					has_schema_privilege($1, 'public', 'create') as "canCreateSchema"`,
			[runtimeRole],
		);
		const rolePrivileges = rolePrivilegeResult.rows[0];

		if (!rolePrivileges) {
			throw new Error("Unable to read runtime role privileges.");
		}

		const { canConnect, canCreateSchema, roleExists } = rolePrivileges;

		if (!roleExists || !canConnect || canCreateSchema) {
			throw new Error("Runtime role database or schema privileges are unsafe.");
		}

		const privileges = (
			await client.query<PrivilegeRow>(
				`select
					tablename as "tableName",
					has_table_privilege($1, format('%I.%I', schemaname, tablename), 'select') as "canSelect",
					has_table_privilege($1, format('%I.%I', schemaname, tablename), 'insert') as "canInsert",
					has_table_privilege($1, format('%I.%I', schemaname, tablename), 'update') as "canUpdate",
					has_table_privilege($1, format('%I.%I', schemaname, tablename), 'delete') as "canDelete"
				 from pg_tables
				 where schemaname = 'public'
				 order by tablename`,
				[runtimeRole],
			)
		).rows;

		const unexpectedDeleteTables = privileges
			.filter((row) => row.canDelete && !allowedDeleteTables.has(row.tableName))
			.map((row) => row.tableName);
		const missingDeleteTables = [...allowedDeleteTables].filter(
			(tableName) => !privileges.some((row) => row.tableName === tableName && row.canDelete),
		);
		const inaccessibleApplicationTables = privileges
			.filter(
				(row) =>
					!excludedTables.has(row.tableName) &&
					(!row.canSelect || !row.canInsert || !row.canUpdate),
			)
			.map((row) => row.tableName);
		const writableMigrationTable = privileges.find(
			(row) =>
				row.tableName === "__drizzle_migrations" &&
				(row.canSelect || row.canInsert || row.canUpdate || row.canDelete),
		);

		if (
			unexpectedDeleteTables.length > 0 ||
			missingDeleteTables.length > 0 ||
			inaccessibleApplicationTables.length > 0 ||
			writableMigrationTable
		) {
			throw new Error(
				JSON.stringify({
					inaccessibleApplicationTables,
					missingDeleteTables,
					unexpectedDeleteTables,
					writableMigrationTable: Boolean(writableMigrationTable),
				}),
			);
		}

		console.log(
			JSON.stringify(
				{
					canConnect,
					canCreateSchema,
					ok: true,
					runtimeRole,
					tableCount: privileges.length,
				},
				null,
				2,
			),
		);
	} finally {
		await client.end();
	}
};

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
