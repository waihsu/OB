import type { ProfileStatus, UserRole } from "@/entities/operations/types";

export const roleClass = (role: UserRole | null) => {
	switch (role) {
		case "admin":
			return "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20";
		case "operator":
			return "bg-secondary text-foreground ring-border";
		case "viewer":
			return "bg-muted text-muted-foreground ring-border";
		default:
			return "bg-muted text-muted-foreground ring-border";
	}
};

export const statusClass = (status: ProfileStatus | null) => {
	switch (status) {
		case "active":
			return "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20";
		case "inactive":
			return "bg-muted text-muted-foreground ring-border";
		case "suspended":
			return "bg-rose-300/10 text-rose-100 ring-rose-300/20";
		default:
			return "bg-muted text-muted-foreground ring-border";
	}
};
