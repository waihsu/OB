import type { UserRole } from "../modules/admin/types";

declare module "hono" {
	interface ContextVariableMap {
		actor?: {
			role: UserRole;
			userId: string;
		};
		playerActor?: {
			email: string;
			name: string;
			sessionId: string;
			userId: string;
		};
		requestId: string;
	}
}
