import {
	Activity,
	BarChart3,
	Bell,
	CircleDollarSign,
	Clock3,
	Command,
	Gauge,
	LayoutDashboard,
	LogOut,
	Menu,
	MessageCircle,
	ReceiptText,
	Search,
	ShieldAlert,
	ShieldCheck,
	Ticket,
	Users,
	WalletCards,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { authClient } from "@/entities/auth/auth-client";
import type { CurrentAdminProfile } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { useRealtimeStatus } from "@/shared/realtime/use-admin-event-stream";

const navGroups = [
	{
		label: "Workspace",
		items: [
			{ icon: LayoutDashboard, label: "Dashboard", to: "/" },
			{ icon: BarChart3, label: "Reports", to: "/reports" },
		],
	},
	{
		label: "Operations",
		items: [
			{ icon: Users, label: "Users", to: "/users" },
			{ icon: Clock3, label: "Draws", to: "/draws" },
			{ icon: Ticket, label: "Bets", to: "/bets" },
			{ icon: WalletCards, label: "Wallets", to: "/wallets" },
			{ icon: MessageCircle, label: "Support", to: "/support" },
			{ icon: ShieldAlert, label: "Risk", to: "/risk" },
			{ icon: Gauge, label: "Limits", to: "/bet-limits" },
		],
	},
	{
		label: "Integrity",
		items: [
			{ icon: ReceiptText, label: "Ledger", to: "/ledger" },
			{ icon: ShieldCheck, label: "Audit", to: "/audit" },
		],
	},
] as const;

export function AdminLayout({
	children,
	profile,
	title = "Dashboard",
	user,
}: {
	children: ReactNode;
	profile?: CurrentAdminProfile;
	title?: string;
	user?: {
		email: string;
		name?: string;
	};
}) {
	const realtime = useRealtimeStatus();
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const queryClient = useQueryClient();
	const [commandOpen, setCommandOpen] = useState(false);
	const [commandQuery, setCommandQuery] = useState("");
	const [mobileNavOpen, setMobileNavOpen] = useState(false);
	const [notificationOpen, setNotificationOpen] = useState(false);
	const commandItems = useMemo(
		() =>
			navGroups.flatMap((group) =>
				group.items.map((item) => ({
					...item,
					group: group.label,
				})),
			),
		[],
	);
	const visibleCommandItems = commandItems.filter((item) => {
		const query = commandQuery.trim().toLowerCase();

		if (!query) {
			return true;
		}

		return `${item.group} ${item.label}`.toLowerCase().includes(query);
	});

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setCommandOpen(true);
			}

			if (event.key === "Escape") {
				setCommandOpen(false);
				setMobileNavOpen(false);
				setNotificationOpen(false);
			}
		};

		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const signOut = async () => {
		await authClient.signOut();
		queryClient.removeQueries({ queryKey: queryKeys.me() });
		await navigate({ search: { redirect: undefined }, to: "/login" });
	};

	const renderNavGroups = (onSelect?: () => void) => (
		<nav className="space-y-4">
			{navGroups.map((group) => (
				<div key={group.label}>
					<div className="ops-eyebrow px-2 text-muted-foreground">
						{group.label}
					</div>
					<div className="mt-1 space-y-0.5">
						{group.items.map((item) => {
							const Icon = item.icon;
							const active =
								item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
							const className = [
								"flex h-9 w-full items-center gap-2 rounded-sm px-2 text-sm transition-all",
								active
									? "bg-primary text-primary-foreground shadow-[0_10px_24px_rgba(79,140,255,0.2)]"
									: "text-sidebar-foreground/76 hover:bg-white/8 hover:text-sidebar-accent-foreground",
							].join(" ");

							return (
								<Link
									className={className}
									key={item.label}
									onClick={onSelect}
									to={item.to}
								>
									<Icon className="size-4" />
									<span className="truncate">{item.label}</span>
								</Link>
							);
						})}
					</div>
				</div>
			))}
		</nav>
	);

	return (
		<div className="min-h-screen text-foreground">
			<aside
				className="fixed inset-y-0 left-0 hidden border-r border-white/10 bg-sidebar/88 px-2.5 py-3 shadow-[18px_0_60px_rgba(0,0,0,0.22)] backdrop-blur-xl lg:block"
				style={{ width: "var(--sidebar-width)" }}
			>
				<div className="flex h-10 items-center gap-2.5 px-2">
					<div className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground shadow-[0_10px_28px_rgba(79,140,255,0.22)]">
						<CircleDollarSign className="size-5" />
					</div>
					<div className="min-w-0">
						<div className="truncate text-sm font-semibold leading-5">OB Console</div>
						<div className="truncate text-xs text-muted-foreground">
							Financial operations
						</div>
					</div>
				</div>

				<div className="mt-5">{renderNavGroups()}</div>
			</aside>

			<div className="lg:pl-[var(--sidebar-width)]">
				<header className="sticky top-0 z-10 border-b border-white/10 bg-card/76 backdrop-blur-xl">
					<div
						className="flex items-center justify-between gap-3 px-4 sm:px-5"
						style={{ height: "var(--top-nav-height)" }}
					>
						<div className="min-w-0">
							<div className="flex min-w-0 items-center gap-2">
								<Button
									className="lg:hidden"
									onClick={() => setMobileNavOpen(true)}
									size="icon"
									title="Open navigation"
									type="button"
									variant="outline"
								>
									<Menu className="size-4" />
								</Button>
								<div className="min-w-0">
									<div className="ops-eyebrow text-muted-foreground">
										Operations
									</div>
									<h1 className="truncate text-base font-semibold leading-tight">
										{title}
									</h1>
								</div>
							</div>
						</div>

						<div className="flex flex-1 items-center justify-end gap-2 text-sm">
							<button
								className="hidden h-8 min-w-[280px] max-w-md flex-1 items-center gap-2 rounded-sm border border-white/10 bg-white/7 px-2.5 text-left text-muted-foreground shadow-xs transition-colors hover:bg-white/10 md:flex"
								onClick={() => setCommandOpen(true)}
								type="button"
							>
								<Search className="size-4" />
								<span className="truncate">Search users, draws, requests</span>
								<kbd className="ml-auto inline-flex h-5 items-center gap-1 rounded-sm border border-white/10 bg-black/20 px-1.5 text-[10px] font-medium text-muted-foreground">
									<Command className="size-3" /> K
								</kbd>
							</button>
							<div className="hidden h-8 items-center gap-2 rounded-sm border border-white/10 bg-white/7 px-2.5 text-xs text-muted-foreground shadow-xs sm:flex">
								<Activity className="size-4 text-emerald-300" />
								<span>{realtime.label}</span>
							</div>
							<div className="relative">
								<Button
									onClick={() => setNotificationOpen((open) => !open)}
									size="icon"
									title="Notifications"
									type="button"
									variant="outline"
								>
									<Bell className="size-4" />
								</Button>
								{notificationOpen ? (
									<div className="absolute right-0 top-10 z-30 w-[min(20rem,calc(100vw-1rem))] overflow-hidden rounded-md border border-white/10 bg-card/96 shadow-[0_24px_70px_rgba(0,0,0,0.34)] backdrop-blur-xl">
										<div className="border-b border-white/10 px-3 py-2">
											<div className="text-sm font-semibold">Notifications</div>
											<div className="text-xs text-muted-foreground">
												Operational queues and warnings
											</div>
										</div>
										<div className="p-2">
											<Link
												className="block rounded-sm px-3 py-2 text-sm hover:bg-white/8"
												onClick={() => setNotificationOpen(false)}
												search={{
													requestStatus: "pending",
													requestType: "withdrawal",
												}}
												to="/wallets"
											>
												<div className="font-medium">Pending withdrawals</div>
												<div className="mt-0.5 text-xs text-muted-foreground">
													Review payout queue
												</div>
											</Link>
											<Link
												className="block rounded-sm px-3 py-2 text-sm hover:bg-white/8"
												onClick={() => setNotificationOpen(false)}
												to="/draws"
											>
												<div className="font-medium">Draw workflow</div>
												<div className="mt-0.5 text-xs text-muted-foreground">
													Check close, result, and settlement state
												</div>
											</Link>
											<Link
												className="block rounded-sm px-3 py-2 text-sm hover:bg-white/8"
												onClick={() => setNotificationOpen(false)}
												to="/risk"
											>
												<div className="font-medium">Risk center</div>
												<div className="mt-0.5 text-xs text-muted-foreground">
													Inspect high-value and repeated signals
												</div>
											</Link>
										</div>
									</div>
								) : null}
							</div>
							<div className="hidden text-right sm:block">
								<div className="text-sm font-medium">{user?.name ?? "Admin"}</div>
								<div className="text-xs text-muted-foreground">
									{profile?.role ?? "viewer"} / {user?.email}
								</div>
							</div>
							<Button onClick={signOut} size="icon" title="Sign out" variant="outline">
								<LogOut className="size-4" />
							</Button>
						</div>
					</div>
				</header>

				<main className="px-4 py-4 sm:px-5">{children}</main>
			</div>

			{mobileNavOpen ? (
				<div
					aria-modal="true"
					className="fixed inset-0 z-50 lg:hidden"
					role="dialog"
				>
					<button
						aria-label="Close navigation"
						className="absolute inset-0 size-full cursor-default bg-black/62 backdrop-blur-sm"
						onClick={() => setMobileNavOpen(false)}
						type="button"
					/>
					<aside className="relative flex h-full w-[min(20rem,88vw)] flex-col border-r border-white/10 bg-sidebar/96 px-3 py-3 shadow-[18px_0_60px_rgba(0,0,0,0.34)]">
						<div className="flex h-10 items-center justify-between gap-3 px-1">
							<div className="flex min-w-0 items-center gap-2.5">
								<div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground shadow-[0_10px_28px_rgba(79,140,255,0.22)]">
									<CircleDollarSign className="size-5" />
								</div>
								<div className="min-w-0">
									<div className="truncate text-sm font-semibold leading-5">
										OB Console
									</div>
									<div className="truncate text-xs text-muted-foreground">
										{profile?.role ?? "viewer"} / {user?.email ?? "admin"}
									</div>
								</div>
							</div>
							<Button
								onClick={() => setMobileNavOpen(false)}
								size="icon"
								title="Close navigation"
								type="button"
								variant="ghost"
							>
								<X className="size-4" />
							</Button>
						</div>
						<div className="mt-5 min-h-0 flex-1 overflow-y-auto pb-3">
							{renderNavGroups(() => setMobileNavOpen(false))}
						</div>
						<div className="border-t border-white/10 pt-3">
							<div className="mb-2 flex items-center gap-2 rounded-sm border border-white/10 bg-white/7 px-2.5 py-2 text-xs text-muted-foreground">
								<Activity className="size-4 text-emerald-300" />
								<span>{realtime.label}</span>
							</div>
							<Button className="w-full" onClick={signOut} variant="outline">
								<LogOut className="size-4" />
								<span>Sign out</span>
							</Button>
						</div>
					</aside>
				</div>
			) : null}

			{commandOpen ? (
				<div
					aria-modal="true"
					className="fixed inset-0 z-50 bg-black/60 p-4 backdrop-blur-sm"
					role="dialog"
				>
					<button
						aria-label="Close command palette"
						className="absolute inset-0 size-full cursor-default"
						onClick={() => setCommandOpen(false)}
						type="button"
					/>
					<div className="relative mx-auto mt-16 max-w-xl overflow-hidden rounded-md border border-white/10 bg-card/96 shadow-[0_24px_70px_rgba(0,0,0,0.38)] backdrop-blur-xl">
						<div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
							<Search className="size-4 text-muted-foreground" />
							<input
								autoFocus
								className="h-8 flex-1 bg-transparent text-sm outline-none"
								onChange={(event) => setCommandQuery(event.target.value)}
								placeholder="Search operations"
								value={commandQuery}
							/>
							<Button
								onClick={() => setCommandOpen(false)}
								size="icon"
								type="button"
								variant="ghost"
							>
								<X className="size-4" />
							</Button>
						</div>
						<div className="max-h-[420px] overflow-y-auto p-2">
							{visibleCommandItems.length === 0 ? (
								<div className="px-3 py-8 text-center text-sm text-muted-foreground">
									No matching operations.
								</div>
							) : (
								visibleCommandItems.map((item) => {
									const Icon = item.icon;

									return (
										<Link
											className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors hover:bg-white/8"
											key={`${item.group}-${item.label}`}
											onClick={() => {
												setCommandOpen(false);
												setCommandQuery("");
											}}
											to={item.to}
										>
											<Icon className="size-4 text-muted-foreground" />
											<span className="flex-1">{item.label}</span>
											<span className="text-xs text-muted-foreground">
												{item.group}
											</span>
										</Link>
									);
								})
							)}
						</div>
					</div>
				</div>
			) : null}
		</div>
	);
}
