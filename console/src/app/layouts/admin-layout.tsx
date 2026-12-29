import {
	Activity,
	BarChart3,
	Bell,
	CircleDollarSign,
	Clock3,
	Command,
	Gauge,
	LayoutDashboard,
	Languages,
	LogOut,
	Menu,
	MessageCircle,
	ReceiptText,
	Search,
	Settings2,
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
import { useAdminI18n, type AdminLocale } from "@/app/admin-i18n";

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
		label: "Configuration",
		items: [{ icon: Settings2, label: "Settings", to: "/settings" }],
	},
	{
		label: "Integrity",
		items: [
			{ icon: ReceiptText, label: "Ledger", to: "/ledger" },
			{ icon: ShieldCheck, label: "Audit", to: "/audit" },
		],
	},
] as const;

function LocaleButton({
	activeLocale,
	locale,
	onSelect,
	t,
}: {
	activeLocale: AdminLocale;
	locale: AdminLocale;
	onSelect: (locale: AdminLocale) => void;
	t: (source: string) => string;
}) {
	const languageLabel = locale === "my" ? "Myanmar" : "English";
	const active = activeLocale === locale;
	return (
		<button
			aria-label={t(`Switch language to ${languageLabel}`)}
			aria-pressed={active}
			className={`inline-flex min-h-8 min-w-9 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
			onClick={() => onSelect(locale)}
			title={t(languageLabel)}
			type="button"
		>
			{locale === "my" ? "မြန်" : "EN"}
		</button>
	);
}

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
	const { locale, setLocale, t } = useAdminI18n();
	const realtime = useRealtimeStatus();
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const currentGroup = navGroups.find((group) =>
		group.items.some((item) =>
			item.to === "/" ? pathname === "/" : pathname.startsWith(item.to),
		),
	)?.label ?? "Workspace";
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

		return `${t(item.group)} ${t(item.label)}`.toLowerCase().includes(query);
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
		<nav aria-label="Main navigation" className="space-y-5">
			{navGroups.map((group) => (
				<div key={group.label}>
					<div className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/75">
						{t(group.label)}
					</div>
					<div className="mt-2 space-y-1">
						{group.items.map((item) => {
							const Icon = item.icon;
							const active =
								item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
							const className = [
								"relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								active
									? "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
									: "text-sidebar-foreground/75 hover:bg-white/[0.045] hover:text-sidebar-accent-foreground",
							].join(" ");

							return (
								<Link
									className={className}
									aria-current={active ? "page" : undefined}
									key={item.label}
									onClick={onSelect}
									to={item.to}
								>
									<Icon aria-hidden="true" className="size-[17px] shrink-0" strokeWidth={1.8} />
										<span className="truncate">{t(item.label)}</span>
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
				className="fixed inset-y-0 left-0 z-20 hidden border-r border-sidebar-border bg-sidebar px-4 py-5 lg:block"
				style={{ width: "var(--sidebar-width)" }}
			>
				<div className="flex h-12 items-center gap-3 px-2">
					<div className="flex size-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
						<CircleDollarSign aria-hidden="true" className="size-5" strokeWidth={1.8} />
					</div>
					<div className="min-w-0">
						<div className="truncate text-[15px] font-semibold leading-5 tracking-[-0.02em]">OB Console</div>
						<div className="truncate text-xs text-muted-foreground">
										{t("Financial operations")}
						</div>
					</div>
				</div>

				<div className="mt-8">{renderNavGroups()}</div>
			</aside>

			<div className="lg:pl-[var(--sidebar-width)]">
				<header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur-lg">
					<div
						className="flex items-center justify-between gap-3 px-4 sm:px-5"
						style={{ height: "var(--top-nav-height)" }}
					>
						<div className="min-w-0">
							<div className="flex min-w-0 items-center gap-2">
								<Button
										aria-label={t("Open navigation")}
										aria-expanded={mobileNavOpen}
										className="size-10 lg:hidden"
									onClick={() => setMobileNavOpen(true)}
									size="icon"
										title={t("Open navigation")}
									type="button"
									variant="outline"
								>
									<Menu className="size-4" />
								</Button>
								<div className="min-w-0">
									<div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
										{t(currentGroup)}
									</div>
									<h1 className="truncate text-lg font-semibold leading-tight tracking-[-0.02em]">
										{t(title)}
									</h1>
								</div>
							</div>
						</div>

						<div className="flex flex-1 items-center justify-end gap-2 text-sm">
							<button
							aria-label={t("Search operations (Command K)")}
									aria-haspopup="dialog"
								className="hidden h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-card text-left text-muted-foreground transition-colors hover:border-white/20 hover:bg-secondary/80 md:flex xl:min-w-[280px] xl:max-w-md xl:flex-1 xl:justify-start xl:px-3"
								onClick={() => setCommandOpen(true)}
								type="button"
							>
								<Search className="size-4" />
									<span className="hidden truncate xl:inline">{t("Search users, draws, requests")}</span>
									<kbd className="ml-auto hidden h-5 items-center gap-1 rounded-sm border border-white/10 bg-black/20 px-1.5 text-[10px] font-medium text-muted-foreground xl:inline-flex">
									<Command className="size-3" /> K
								</kbd>
							</button>
								<div className="hidden h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs text-muted-foreground xl:flex">
								<Activity className="size-4 text-emerald-300" />
								<span>{t(realtime.label)}</span>
							</div>
							<div aria-label={t("Language")} className="hidden items-center gap-0.5 rounded-lg border border-border bg-card p-0.5 sm:flex" role="group">
								<Languages aria-hidden="true" className="ml-2 size-4 text-muted-foreground" />
								<LocaleButton locale="my" activeLocale={locale} onSelect={setLocale} t={t} />
								<LocaleButton locale="en" activeLocale={locale} onSelect={setLocale} t={t} />
							</div>
							<div className="relative">
								<Button
									onClick={() => setNotificationOpen((open) => !open)}
									size="icon"
										aria-label={t("Notifications")}
										aria-controls="notification-menu"
										aria-expanded={notificationOpen}
										title={t("Notifications")}
									type="button"
									variant="outline"
								>
									<Bell className="size-4" />
								</Button>
								{notificationOpen ? (
									<div className="absolute right-0 top-12 z-30 w-[min(20rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-border bg-popover shadow-[0_20px_60px_rgba(0,0,0,0.38)]" id="notification-menu">
										<div className="border-b border-white/10 px-3 py-2">
											<div className="text-sm font-semibold">{t("Notifications")}</div>
											<div className="text-xs text-muted-foreground">
												{t("Operational queues and warnings")}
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
												<div className="font-medium">{t("Pending withdrawals")}</div>
												<div className="mt-0.5 text-xs text-muted-foreground">
													{t("Review payout queue")}
												</div>
											</Link>
											<Link
												className="block rounded-sm px-3 py-2 text-sm hover:bg-white/8"
												onClick={() => setNotificationOpen(false)}
												to="/draws"
											>
												<div className="font-medium">{t("Draw workflow")}</div>
												<div className="mt-0.5 text-xs text-muted-foreground">
													{t("Check close, result, and settlement state")}
												</div>
											</Link>
											<Link
												className="block rounded-sm px-3 py-2 text-sm hover:bg-white/8"
												onClick={() => setNotificationOpen(false)}
												to="/risk"
											>
												<div className="font-medium">{t("Risk center")}</div>
												<div className="mt-0.5 text-xs text-muted-foreground">
													{t("Inspect high-value and repeated signals")}
												</div>
											</Link>
										</div>
									</div>
								) : null}
							</div>
							<div className="hidden max-w-48 text-right xl:block">
								<div className="text-sm font-medium">{user?.name ?? t("Admin")}</div>
								<div className="text-xs text-muted-foreground">
									{t(profile?.role ?? "viewer")} / {user?.email}
								</div>
							</div>
							<Button aria-label={t("Sign out")} onClick={signOut} size="icon" title={t("Sign out")} variant="outline">
								<LogOut className="size-4" />
							</Button>
						</div>
					</div>
				</header>

				<main className="mx-auto w-full max-w-[1760px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
			</div>

			{mobileNavOpen ? (
				<div
					aria-modal="true"
					aria-label={t("Main navigation")}
					className="fixed inset-0 z-50 lg:hidden"
					role="dialog"
				>
					<button
						aria-label="Close navigation"
						className="absolute inset-0 size-full cursor-default bg-black/62 backdrop-blur-sm"
						onClick={() => setMobileNavOpen(false)}
						type="button"
					/>
					<aside className="relative flex h-full w-[min(20rem,88vw)] flex-col border-r border-sidebar-border bg-sidebar px-4 py-4 shadow-[18px_0_60px_rgba(0,0,0,0.34)]">
						<div className="flex h-10 items-center justify-between gap-3 px-1">
							<div className="flex min-w-0 items-center gap-2.5">
								<div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
									<CircleDollarSign className="size-5" />
								</div>
								<div className="min-w-0">
									<div className="truncate text-sm font-semibold leading-5">
										OB Console
									</div>
									<div className="truncate text-xs text-muted-foreground">
										{t(profile?.role ?? "viewer")} / {user?.email ?? t("Admin")}
									</div>
								</div>
							</div>
							<Button
								onClick={() => setMobileNavOpen(false)}
								size="icon"
								aria-label={t("Close navigation")}
								title={t("Close navigation")}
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
								<span>{t(realtime.label)}</span>
							</div>
							<div aria-label={t("Language")} className="flex items-center justify-center gap-2 pb-3" role="group">
								<Languages aria-hidden="true" className="size-4 text-muted-foreground" />
								<LocaleButton locale="my" activeLocale={locale} onSelect={setLocale} t={t} />
								<LocaleButton locale="en" activeLocale={locale} onSelect={setLocale} t={t} />
							</div>
							<Button className="w-full" onClick={signOut} variant="outline">
								<LogOut className="size-4" />
								<span>{t("Sign out")}</span>
							</Button>
						</div>
					</aside>
				</div>
			) : null}

			{commandOpen ? (
				<div
					aria-modal="true"
					aria-label="Search operations"
					className="fixed inset-0 z-50 bg-black/60 p-4 backdrop-blur-sm"
					role="dialog"
				>
					<button
						aria-label="Close command palette"
						className="absolute inset-0 size-full cursor-default"
						onClick={() => setCommandOpen(false)}
						type="button"
					/>
				<div className="relative mx-auto mt-16 max-w-xl overflow-hidden rounded-xl border border-border bg-popover shadow-[0_24px_70px_rgba(0,0,0,0.38)]">
						<div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
							<Search className="size-4 text-muted-foreground" />
							<input
								autoFocus
											aria-label={t("Search operations")}
								className="h-8 flex-1 bg-transparent text-sm outline-none"
								onChange={(event) => setCommandQuery(event.target.value)}
										placeholder={t("Search operations")}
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
									{t("No matching operations.")}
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
											<span className="flex-1">{t(item.label)}</span>
											<span className="text-xs text-muted-foreground">
												{t(item.group)}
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
