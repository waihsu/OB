import { Loader2 } from "lucide-react";
import type { AdminUser } from "@/entities/operations/types";
import { AccessBadge } from "./access-badge";
import { ProfileControls } from "./profile-controls";
import { UserQuickActions } from "./user-quick-actions";
import { formatAmount, formatDateTime } from "../utils/user-formatters";
import { roleClass, statusClass } from "../utils/user-status";

export function UsersTable({
	canManage,
	isLoading,
	rows,
}: {
	canManage: boolean;
	isLoading: boolean;
	rows: AdminUser[];
}) {
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading users</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				No users found.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Users</h2>
				<div className="text-xs text-muted-foreground">
					{rows.length} visible
				</div>
			</div>
			<div className="overflow-x-auto">
				<table className="table-sticky w-full min-w-[920px] text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">User</th>
							<th className="px-4 py-3 font-medium">Wallet</th>
							<th className="px-4 py-3 font-medium">Verified</th>
							<th className="px-4 py-3 font-medium">Created</th>
							<th className="px-4 py-3 font-medium">Access</th>
							<th className="px-4 py-3 font-medium">Actions</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<tr
								className="border-t border-white/8 align-top transition-colors hover:bg-white/[0.03]"
								key={row.userId}
							>
								<td className="px-4 py-4">
									<div className="font-semibold">{row.name}</div>
									<div className="mt-1 text-xs text-muted-foreground">
										{row.email}
									</div>
									<div className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
										{row.userId}
									</div>
								</td>
								<td className="ops-value px-4 py-4 text-base">
									{formatAmount(row.walletBalance)}
								</td>
								<td className="px-4 py-4">
									<AccessBadge
										label={row.emailVerified ? "verified" : "unverified"}
										tone={
											row.emailVerified
												? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
												: "bg-amber-50 text-amber-700 ring-amber-600/20"
										}
									/>
								</td>
								<td className="px-4 py-4 text-muted-foreground">
									{formatDateTime(row.createdAt)}
								</td>
								<td className="px-4 py-4">
									<div className="mb-3 flex flex-wrap gap-2">
										<AccessBadge
											label={row.role ?? "no role"}
											tone={roleClass(row.role)}
										/>
										<AccessBadge
											label={row.status ?? "no status"}
											tone={statusClass(row.status)}
										/>
									</div>
									<ProfileControls canManage={canManage} user={row} />
								</td>
								<td className="px-4 py-4">
									<UserQuickActions user={row} />
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}
