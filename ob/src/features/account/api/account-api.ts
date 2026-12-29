import { playerApiFetch } from "@/lib/api";
import type { AccountOverview, ChangePasswordInput, PlayerProfile, PlayerSecuritySummary, PlayerSession, RevokeOtherSessionsResult } from "../types/account.types";

export const loadAccountOverview = async (): Promise<AccountOverview> => {
	const [profile, security, sessions] = await Promise.all([
		playerApiFetch<PlayerProfile>("/player/me"),
		playerApiFetch<PlayerSecuritySummary>("/player/me/security"),
		playerApiFetch<PlayerSession[]>("/player/me/sessions"),
	]);
	return { profile, security, sessions };
};

export const updatePlayerName = (name: string) => playerApiFetch<PlayerProfile>("/player/me", { body: JSON.stringify({ name }), method: "PATCH" });
export const updatePlayerPassword = (input: ChangePasswordInput) => playerApiFetch<{ changed: boolean }>("/player/me/password", { body: JSON.stringify(input), method: "POST" });
export const revokeOtherPlayerSessions = () => playerApiFetch<RevokeOtherSessionsResult>("/player/me/sessions/revoke-others", { method: "POST" });
