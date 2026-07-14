import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.TEST_DATABASE_URL;

if (!databaseUrl) {
	throw new Error("TEST_DATABASE_URL is required for test migrations");
}

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/database/schema/**/*.ts",
	out: "./drizzle",
	dbCredentials: { url: databaseUrl },
	migrations: { schema: "public", table: "__drizzle_migrations" },
	strict: true,
	verbose: true,
});
