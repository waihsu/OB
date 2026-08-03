import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_OWNER_URL?.trim() || process.env.DATABASE_URL;

if (!databaseUrl) {
	throw new Error("DATABASE_OWNER_URL or DATABASE_URL is required for Drizzle Kit");
}

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/database/schema/**/*.ts",
	out: "./drizzle",
	dbCredentials: {
		url: databaseUrl,
	},
	migrations: {
		schema: "public",
		table: "__drizzle_migrations",
	},
	strict: true,
	verbose: true,
});
