import { Loader2 } from "lucide-react";
import type { AdminUser } from "@/entities/operations/types";
import { AccessBadge } from "./access-badge";
import { ProfileControls } from "./profile-controls";
import { UserQuickActions } from "./user-quick-actions";
import { CopyUserIdButton } from "./copy-user-id-button";
import { VerifyUserButton } from "./verify-user-button";
import { formatAmount, formatDateTime } from "../utils/user-formatters";
import { roleClass, statusClass } from "../utils/user-status";
import { useAdminI18n } from "@/app/admin-i18n";

export function UsersTable({
	canManage,
	isLoading,
	rows,
}: {
	canManage: boolean;
	isLoading: boolean;
	rows: AdminUser[];
}) {
	const { t } = useAdminI18n();
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>{t("Loading users")}</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				{t("No users found.")}
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{t("Users")}</h2>
				<div className="text-xs text-muted-foreground">
					{t("{{count}} visible", { count: rows.length })}
				</div>
			</div>
			<div className="hidden overflow-x-auto xl:block">
				<table className="table-sticky w-full min-w-[920px] text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">{t("User")}</th>
							<th className="px-4 py-3 font-medium">{t("Wallet")}</th>
							<th className="px-4 py-3 font-medium">{t("Verified")}</th>
							<th className="px-4 py-3 font-medium">{t("Created")}</th>
							<th className="px-4 py-3 font-medium">{t("Access")}</th>
							<th className="px-4 py-3 font-medium">{t("Actions")}</th>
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
									<div className="mt-1 flex items-center gap-1">
										<div className="max-w-64 truncate font-mono text-xs text-muted-foreground">
											{row.userId}
										</div>
										<CopyUserIdButton userId={row.userId} />
									</div>
								</td>
								<td className="ops-value px-4 py-4 text-base">
									{formatAmount(row.walletBalance)}
								</td>
								<td className="px-4 py-4">
									<AccessBadge
										label={t(row.emailVerified ? "verified" : "unverified")}
										tone={
											row.emailVerified
												? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
												: "bg-amber-50 text-amber-700 ring-amber-600/20"
										}
									/>
									{!row.emailVerified ? (
										<div className="mt-2">
											<VerifyUserButton canManage={canManage} userId={row.userId} />
										</div>
									) : null}
								</td>
								<td className="px-4 py-4 text-muted-foreground">
									{formatDateTime(row.createdAt)}
								</td>
								<td className="px-4 py-4">
									<div className="mb-3 flex flex-wrap gap-2">
										<AccessBadge
											label={t(row.role ?? "no role")}
											tone={roleClass(row.role)}
										/>
										<AccessBadge
											label={t(row.status ?? "no status")}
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
			<div className="grid gap-3 p-3 xl:hidden">
				{rows.map((row) => (
					<article className="rounded-lg border border-white/10 bg-card p-3" key={row.userId}>
						<div className="flex min-w-0 items-start justify-between gap-3">
							<div className="min-w-0">
								<div className="truncate font-semibold">{row.name}</div>
								<div className="truncate text-xs text-muted-foreground">{row.email}</div>
							</div>
							<div className="shrink-0 text-right">
								<div className="text-[10px] text-muted-foreground">{t("Wallet")}</div>
								<div className="ops-value">{formatAmount(row.walletBalance)}</div>
							</div>
						</div>
						<div className="mt-3 flex min-w-0 items-center gap-2 border-t border-white/8 pt-2">
							<div className="min-w-0 flex-1">
								<div className="text-[10px] text-muted-foreground">{t("User ID")}</div>
								<div className="truncate font-mono text-xs text-muted-foreground">{row.userId}</div>
							</div>
							<CopyUserIdButton userId={row.userId} />
						</div>
						<div className="mt-3 flex flex-wrap items-center gap-2">
							<AccessBadge
								label={t(row.emailVerified ? "verified" : "unverified")}
								tone={row.emailVerified ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-amber-50 text-amber-700 ring-amber-600/20"}
							/>
							{!row.emailVerified ? <VerifyUserButton canManage={canManage} userId={row.userId} /> : null}
						</div>
						<div className="mt-3 flex flex-wrap gap-2">
							<AccessBadge label={t(row.role ?? "no role")} tone={roleClass(row.role)} />
							<AccessBadge label={t(row.status ?? "no status")} tone={statusClass(row.status)} />
						</div>
						<div className="mt-3 border-t border-white/8 pt-3">
							<ProfileControls canManage={canManage} user={row} />
							<div className="mt-3">
								<UserQuickActions user={row} />
							</div>
						</div>
					</article>
				))}
			</div>
		</section>
	);
}
