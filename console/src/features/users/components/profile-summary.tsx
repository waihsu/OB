import type { AdminUser } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { CopyUserIdButton } from "./copy-user-id-button";
import { formatAmount, formatDateTime } from "../utils/user-formatters";

export function ProfileSummary({ user }: { user: AdminUser }) {
	return (
		<section className="rounded-md border bg-card p-4 shadow-sm">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div>
					<h2 className="text-lg font-semibold">{user.name}</h2>
					<div className="mt-1 text-sm text-muted-foreground">{user.email}</div>
					<div className="mt-1 flex items-center gap-1">
						<div className="max-w-full break-all font-mono text-xs text-muted-foreground">
							{user.userId}
						</div>
						<CopyUserIdButton userId={user.userId} />
					</div>
					<div className="mt-3 flex flex-wrap gap-2">
						<StatusBadge status={user.role ?? "no role"} />
						<StatusBadge status={user.status ?? "no status"} />
						<StatusBadge
							status={user.emailVerified ? "email verified" : "email unverified"}
						/>
					</div>
				</div>
				<div className="grid gap-2 text-sm sm:grid-cols-2 lg:min-w-96">
					<div className="rounded-sm border bg-muted/30 px-3 py-2">
						<div className="text-xs uppercase text-muted-foreground">Wallet</div>
						<div className="mt-1 font-semibold">
							{formatAmount(user.walletBalance)}
						</div>
					</div>
					<div className="rounded-sm border bg-muted/30 px-3 py-2">
						<div className="text-xs uppercase text-muted-foreground">Created</div>
						<div className="mt-1 font-semibold">
							{formatDateTime(user.createdAt)}
						</div>
					</div>
					<div className="rounded-sm border bg-muted/30 px-3 py-2 sm:col-span-2">
						<div className="text-xs uppercase text-muted-foreground">Updated</div>
						<div className="mt-1 font-semibold">
							{formatDateTime(user.updatedAt)}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
