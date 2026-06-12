export const userRoles = ["admin", "operator", "viewer"] as const;
export type UserRole = (typeof userRoles)[number];

export const profileStatuses = ["active", "inactive", "suspended"] as const;
export type ProfileStatus = (typeof profileStatuses)[number];

export const roleRank: Record<UserRole, number> = {
	admin: 3,
	operator: 2,
	viewer: 1,
};
