import { closeDatabase } from "../database/postgres";

export const registerShutdownHooks = () => {
	const shutdown = async (signal: NodeJS.Signals) => {
		console.info(`Received ${signal}. Closing PostgreSQL pool...`);
		await closeDatabase();
		process.exit(0);
	};

	process.once("SIGINT", shutdown);
	process.once("SIGTERM", shutdown);
};
