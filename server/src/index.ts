import { createApp } from "./app";
import { registerShutdownHooks } from "./lifecycle/shutdown";
export type { WalletProofFileRouter } from "./modules/upload/uploadthing";

const app = createApp();

registerShutdownHooks();

export default app;
