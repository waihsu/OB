import { createApp } from "./app";
import { env } from "./config/env";
import { registerShutdownHooks } from "./lifecycle/shutdown";
export type { WalletProofFileRouter } from "./modules/upload/uploadthing";

const app = createApp();

registerShutdownHooks();

const server = Bun.serve({
	fetch: app.fetch,
	port: env.PORT,
});

console.info(`Started server: http://localhost:${server.port}`);
