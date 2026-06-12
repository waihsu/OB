import { createAuthClient } from "better-auth/react";
import { API_BASE_URL } from "@/shared/api/config";

export const authClient = createAuthClient({
	baseURL: API_BASE_URL,
	basePath: "/api/console/auth",
});
