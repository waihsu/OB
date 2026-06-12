import {
	type LucideIcon,
	Loader2,
	Mail,
	Plus,
	RefreshCcw,
	Save,
	Search,
	ShieldCheck,
	ShieldAlert,
	Ticket,
	Users,
	WalletCards,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type {
	AdminUser,
	CurrentAdminProfile,
	ProfileStatus,
	UserFilters,
	UserRole,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

const formatAmount = (value: number | null) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

const roleClass = (role: UserRole | null) => {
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

const statusClass = (status: ProfileStatus | null) => {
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

function AccessBadge({
	label,
	tone,
}: {
	label: string;
	tone: string;
}) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}
		>
			{label}
		</span>
	);
}

function UserMetricCard({
	detail,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	icon: LucideIcon;
	label: string;
	tone?: "danger" | "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		danger: "border-rose-300/25 bg-rose-300/8 text-rose-100",
		neutral: "border-white/10 bg-white/5 text-sky-100",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/25 bg-rose-300/12 text-rose-200",
		neutral: "border-white/10 bg-white/7 text-sky-200",
		success: "border-emerald-300/25 bg-emerald-300/12 text-emerald-200",
		warning: "border-amber-300/25 bg-amber-300/14 text-amber-200",
	}[tone];

	return (
		<div
			className={`rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="truncate text-xs text-muted-foreground">{label}</div>
					<div className="ops-value font-semibold">{value}</div>
					{detail ? (
						<div className="truncate text-[10px] text-muted-foreground">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
			</div>
		</div>
	);
}

function UsersSummaryStrip({
	activeConsole,
	admins,
	totalUsers,
	verifiedEmails,
}: {
	activeConsole: number;
	admins: number;
	totalUsers: number;
	verifiedEmails: number;
}) {
	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">User directory</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{totalUsers}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Player accounts, wallet balances, and console access controls in one operator view.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Admins</div>
							<div className="ops-value mt-1">{admins}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Active</div>
							<div className="ops-value mt-1">{activeConsole}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Verified</div>
							<div className="ops-value mt-1">{verifiedEmails}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					admins > 1
						? "border-amber-300/25 bg-amber-300/10"
						: "border-emerald-300/20 bg-emerald-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<ShieldCheck className="size-5 text-sky-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">Access governance</div>
						<div className="mt-1 text-xs text-muted-foreground">
							Use role and status controls only for console access. Player betting access is separate.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function CreateUserForm({ canManage }: { canManage: boolean }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("player1234");
	const createUser = useMutation({
		mutationFn: operationsApi.createUser,
		onSuccess: async () => {
			setName("");
			setEmail("");
			setPassword("player1234");
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			showToast({
				message: email,
				title: "User created",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "User creation failed",
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		createUser.mutate({ email, name, password });
	};

	return (
		<form className="ops-card" onSubmit={submit}>
			<div className="border-b border-white/10 px-4 py-3">
				<div className="ops-eyebrow">Account desk</div>
				<h2 className="text-sm font-semibold">Create user</h2>
				<p className="mt-1 text-xs text-muted-foreground">
					Create player login accounts. Console roles are managed in the user table.
				</p>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-3">
				<label className="space-y-2">
					<span className="text-sm font-medium">Name</span>
					<input
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						onChange={(event) => setName(event.target.value)}
						required
						value={name}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Email</span>
					<input
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						onChange={(event) => setEmail(event.target.value)}
						required
						type="email"
						value={email}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Password</span>
					<input
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						minLength={8}
						onChange={(event) => setPassword(event.target.value)}
						required
						type="text"
						value={password}
					/>
				</label>
			</div>

			<div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
				<div className="text-sm text-muted-foreground">
					{canManage ? "Admin access enabled" : "Admin role required"}
				</div>
				<Button disabled={!canManage || createUser.isPending} type="submit">
					{createUser.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Create</span>
				</Button>
			</div>

			{createUser.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(createUser.error)}
				</div>
			) : null}
		</form>
	);
}

function ProfileControls({
	canManage,
	user,
}: {
	canManage: boolean;
	user: AdminUser;
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [role, setRole] = useState<UserRole>(user.role ?? "viewer");
	const [status, setStatus] = useState<ProfileStatus>(user.status ?? "inactive");
	const saveProfile = useMutation({
		mutationFn: operationsApi.upsertProfile,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.profiles() });
			showToast({
				message: `${user.name} is ${status} as ${role}.`,
				title: "Access updated",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Access update failed",
				tone: "error",
			});
		},
	});

	return (
		<div className="flex flex-wrap items-center gap-2">
			<select
				className="h-8 rounded-sm border border-white/10 bg-black/25 px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
				disabled={!canManage || saveProfile.isPending}
				onChange={(event) => setRole(event.target.value as UserRole)}
				value={role}
			>
				<option value="viewer">viewer</option>
				<option value="operator">operator</option>
				<option value="admin">admin</option>
			</select>
			<select
				className="h-8 rounded-sm border border-white/10 bg-black/25 px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
				disabled={!canManage || saveProfile.isPending}
				onChange={(event) => setStatus(event.target.value as ProfileStatus)}
				value={status}
			>
				<option value="inactive">inactive</option>
				<option value="active">active</option>
				<option value="suspended">suspended</option>
			</select>
			<Button
				disabled={!canManage || saveProfile.isPending}
				onClick={() =>
					saveProfile.mutate({
						role,
						status,
						userId: user.userId,
					})
				}
				size="sm"
				type="button"
				variant="outline"
			>
				{saveProfile.isPending ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<Save className="size-4" />
				)}
				<span>Save</span>
			</Button>
			{saveProfile.isError ? (
				<div className="text-xs text-destructive">
					{getErrorMessage(saveProfile.error)}
				</div>
			) : null}
		</div>
	);
}

function UserQuickActions({ user }: { user: AdminUser }) {
	return (
		<div className="flex flex-wrap gap-2">
			<Button asChild size="sm">
				<Link params={{ userId: user.userId }} to="/users/$userId">
					<Users className="size-4" />
					<span>Detail</span>
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link search={{ userId: user.userId }} to="/bets">
					<Ticket className="size-4" />
					<span>Bets</span>
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link
					search={{ requestStatus: "pending", userId: user.userId }}
					to="/wallets"
				>
					<WalletCards className="size-4" />
					<span>Wallet</span>
				</Link>
			</Button>
		</div>
	);
}

function UsersTable({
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
				<table className="table-sticky w-full text-left text-sm">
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
							<tr className="border-t border-white/8 align-top transition-colors hover:bg-white/[0.03]" key={row.userId}>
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

function UsersFiltersForm({
	filters,
	onChange,
}: {
	filters: UserFilters;
	onChange: (filters: UserFilters) => void;
}) {
	const [search, setSearch] = useState(filters.search ?? "");
	const [role, setRole] = useState<UserRole | "all">(filters.role ?? "all");
	const [status, setStatus] = useState<ProfileStatus | "all">(
		filters.status ?? "all",
	);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			role: role === "all" ? undefined : role,
			search: search.trim() || undefined,
			status: status === "all" ? undefined : status,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_150px_160px_auto]">
				<input
					className="ops-input"
					onChange={(event) => setSearch(event.target.value)}
					placeholder="Search name or email"
					value={search}
				/>
				<select
					className="ops-input"
					onChange={(event) => setRole(event.target.value as UserRole | "all")}
					value={role}
				>
					<option value="all">Any role</option>
					<option value="admin">admin</option>
					<option value="operator">operator</option>
					<option value="viewer">viewer</option>
				</select>
				<select
					className="ops-input"
					onChange={(event) =>
						setStatus(event.target.value as ProfileStatus | "all")
					}
					value={status}
				>
					<option value="all">Any status</option>
					<option value="active">active</option>
					<option value="inactive">inactive</option>
					<option value="suspended">suspended</option>
				</select>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}

export function UsersPage() {
	const queryClient = useQueryClient();
	const [filters, setFilters] = useState<UserFilters>({});
	const [page, setPage] = useState(0);
	const pagedFilters = {
		...filters,
		limit: DEFAULT_PAGE_SIZE + 1,
		offset: getPageOffset(page),
	};
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canManage = profile?.role === "admin";
	const users = useQuery({
		queryFn: () => operationsApi.listUsers(pagedFilters),
		queryKey: queryKeys.users(pagedFilters),
	});
	const rows = getPageRows(users.data);
	const hasNext = hasNextPage(users.data);
	const totalUsers = rows.length;
	const adminCount = rows.filter((row) => row.role === "admin").length;
	const activeConsoleCount = rows.filter((row) => row.status === "active").length;
	const verifiedEmailCount = rows.filter((row) => row.emailVerified).length;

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
						onClick={() =>
							void queryClient.invalidateQueries({ queryKey: queryKeys.users() })
						}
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

			<UsersFiltersForm
				filters={filters}
				onChange={(nextFilters) => {
					setPage(0);
					setFilters(nextFilters);
				}}
			/>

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
