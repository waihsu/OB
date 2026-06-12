import type { UserRole } from "../modules/admin/types";

declare module "hono" {
	interface ContextVariableMap {
		actor?: {
			role: UserRole;
			userId: string;
		};
		requestId: string;
	}
}
