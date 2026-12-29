export type PlayerProfile = {
	email: string;
	emailVerified: boolean;
	name: string;
	userId: string;
	walletBalance: number | null;
};

export type PlayerSecuritySummary = {
	email: string;
	emailVerified: boolean;
	hasPassword: boolean;
	linkedProviders: string[];
	updatedAt: string;
};

export type PlayerSession = {
	createdAt: string;
	expiresAt: string;
	id: string;
	ipAddress: string | null;
	isCurrent: boolean;
	userAgent: string | null;
};

export type AccountOverview = {
	profile: PlayerProfile;
	security: PlayerSecuritySummary;
	sessions: PlayerSession[];
};

export type ChangePasswordInput = { currentPassword: string; newPassword: string };
export type RevokeOtherSessionsResult = { revokedCount: number };
