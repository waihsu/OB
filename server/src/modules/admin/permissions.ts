import type { UserRole } from "./types";

export const adminPermissions = [
	"audit.read",
	"bet.read",
	"bet.write",
	"betLimit.read",
	"betLimit.write",
	"draw.read",
	"draw.write",
	"paymentAccount.read",
	"paymentAccount.write",
	"profile.read",
	"profile.write",
	"realtime.read",
	"report.read",
	"report.signoff",
	"settlement.write",
	"support.read",
	"support.write",
	"treasury.read",
	"treasury.write",
	"wallet.read",
	"wallet.write",
] as const;

export type AdminPermission = (typeof adminPermissions)[number];

const viewerPermissions = [
	"audit.read",
	"bet.read",
	"betLimit.read",
	"draw.read",
	"paymentAccount.read",
	"profile.read",
	"realtime.read",
	"report.read",
	"support.read",
	"wallet.read",
] as const satisfies readonly AdminPermission[];

const operatorPermissions = [
	...viewerPermissions,
	"bet.write",
	"draw.write",
	"settlement.write",
	"support.write",
	"wallet.write",
] as const satisfies readonly AdminPermission[];

const adminOnlyPermissions = [
	"betLimit.write",
	"paymentAccount.write",
	"profile.write",
	"report.signoff",
	"treasury.read",
	"treasury.write",
] as const satisfies readonly AdminPermission[];

export const rolePermissions = {
	admin: [...operatorPermissions, ...adminOnlyPermissions],
	operator: operatorPermissions,
	viewer: viewerPermissions,
} as const satisfies Record<UserRole, readonly AdminPermission[]>;

export const hasPermission = (
	role: UserRole,
	permission: AdminPermission,
) => (rolePermissions[role] as readonly AdminPermission[]).includes(permission);
