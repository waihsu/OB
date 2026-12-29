import { Plus, RefreshCcw, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { CreateUserForm } from "./components/create-user-form";
import { UsersFiltersForm } from "./components/users-filters-form";
import { UsersSummaryStrip } from "./components/users-summary-strip";
import { UsersTable } from "./components/users-table";
import { useUsersPage } from "./hooks/use-users-page";
import { getErrorMessage } from "./utils/user-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function UsersPage() {
	const { t } = useAdminI18n();
	const [createOpen, setCreateOpen] = useState(false);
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
		visibleUserCount,
		updateFilters,
		users,
		verifiedEmailCount,
	} = useUsersPage();

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<h2 className="ops-title mt-1 font-semibold">{t("User management")}</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("Create users, review balances, and manage console access.")}
						</p>
					</div>
					<Button
						onClick={() => void refreshUsers()}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>{t("Refresh")}</span>
					</Button>
				</div>
				<UsersSummaryStrip
					activeConsole={activeConsoleCount}
					admins={adminCount}
					visibleUsers={visibleUserCount}
					verifiedEmails={verifiedEmailCount}
				/>
			</section>

			{!canManage ? (
				<div className="rounded-lg border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
					{t("This screen is visible, but creating users and editing roles requires admin role.")}
				</div>
			) : null}

			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
					<div className="flex items-start gap-3">
						<span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground">
							<UserRoundPlus aria-hidden="true" className="size-4" />
						</span>
						<div>
							<h2 className="text-sm font-semibold">{t("Create player account")}</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								{t("Add a new player login when needed.")}
							</p>
						</div>
					</div>
					<Button
						aria-controls="create-player-account-form"
						aria-expanded={createOpen}
						className="sm:shrink-0"
						disabled={!canManage}
						onClick={() => setCreateOpen((open) => !open)}
						type="button"
						variant={createOpen ? "outline" : "default"}
					>
						<Plus className="size-4" />
						<span>{t(createOpen ? "Close" : "Create user")}</span>
					</Button>
				</div>
				{createOpen ? (
					<div className="border-t border-border" id="create-player-account-form">
						<CreateUserForm canManage={canManage} />
					</div>
				) : null}
			</section>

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
