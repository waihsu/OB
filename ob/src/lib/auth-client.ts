import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { playerAuthBaseUrl } from "./runtime";

export const authClient = createAuthClient({
	baseURL: playerAuthBaseUrl,
	plugins: [
		expoClient({
			cookiePrefix: "ob-player",
			scheme: "ob",
			storage: SecureStore,
			storagePrefix: "ob-player",
		}),
	],
});
