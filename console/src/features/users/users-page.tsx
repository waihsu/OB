import {
	Mail,
	RefreshCcw,
	ShieldAlert,
	ShieldCheck,
	Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { CreateUserForm } from "./components/create-user-form";
import { UserMetricCard } from "./components/user-metric-card";
import { UsersFiltersForm } from "./components/users-filters-form";
import { UsersSummaryStrip } from "./components/users-summary-strip";
import { UsersTable } from "./components/users-table";
import { useUsersPage } from "./hooks/use-users-page";
import { getErrorMessage } from "./utils/user-formatters";

export function UsersPage() {
	const {
		activeConsoleCount,
		adminCount,
		canManage,
		filters,
		hasNext,
		page,
		refreshUsers,
		rows,
		setPage,
		totalUsers,
		updateFilters,
		users,
		verifiedEmailCount,
	} = useUsersPage();

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">User operations</div>
						<h2 className="ops-title mt-1 font-semibold">User management</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Create users, review balances, and manage console access.
						</p>
					</div>
					<Button
						onClick={() => void refreshUsers()}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
				<UsersSummaryStrip
					activeConsole={activeConsoleCount}
					admins={adminCount}
					totalUsers={totalUsers}
					verifiedEmails={verifiedEmailCount}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-4">
					<UserMetricCard
						detail="Visible page rows"
						icon={Users}
						label="Users"
						value={String(totalUsers)}
					/>
					<UserMetricCard
						detail="Full console access"
						icon={ShieldAlert}
						label="Admins"
						tone={adminCount > 1 ? "warning" : "neutral"}
						value={String(adminCount)}
					/>
					<UserMetricCard
						detail="Can access console"
						icon={ShieldCheck}
						label="Active console"
						tone={activeConsoleCount > 0 ? "success" : "neutral"}
						value={String(activeConsoleCount)}
					/>
					<UserMetricCard
						detail="Email verification"
						icon={Mail}
						label="Verified emails"
						tone={verifiedEmailCount > 0 ? "success" : "warning"}
						value={String(verifiedEmailCount)}
					/>
				</div>
			</section>

			<div className="rounded-sm border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
				{canManage
					? "Create users here for betting and use role/status controls only for admin console access."
					: "This screen is visible, but creating users and editing roles requires admin role."}
			</div>

			<CreateUserForm canManage={canManage} />

			<UsersFiltersForm filters={filters} onChange={updateFilters} />

			{users.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(users.error)}
				</div>
			) : null}

			<UsersTable
				canManage={canManage}
				isLoading={users.isPending}
				rows={rows}
			/>
			<PaginationControls
				hasNext={hasNext}
				isLoading={users.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
