import type { ProfileStatus, UserRole } from "@/entities/operations/types";

export const roleClass = (role: UserRole | null) => {
	switch (role) {
		case "admin":
			return "bg-rose-50 text-rose-700 ring-rose-600/20";
		case "operator":
			return "bg-sky-50 text-sky-700 ring-sky-600/20";
		case "viewer":
			return "bg-slate-50 text-slate-700 ring-slate-600/20";
		default:
			return "bg-muted text-muted-foreground ring-border";
	}
};

export const statusClass = (status: ProfileStatus | null) => {
	switch (status) {
		case "active":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "inactive":
			return "bg-slate-50 text-slate-700 ring-slate-600/20";
		case "suspended":
			return "bg-rose-50 text-rose-700 ring-rose-600/20";
		default:
			return "bg-muted text-muted-foreground ring-border";
	}
};
