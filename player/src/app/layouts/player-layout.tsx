import {
	Activity,
	Bell,
	ChevronDown,
	CircleDollarSign,
	History,
	Home,
	LogOut,
	MessageCircle,
	Receipt,
	Trophy,
	UserCircle,
	WalletCards,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { authClient } from "@/entities/auth/auth-client";
import type { PlayerProfile } from "@/entities/operations/types";
import { useRealtimeStatus } from "@/shared/realtime/use-player-event-stream";

const navItems = [
	{ desktop: true, icon: Home, label: "Home", mobile: true, to: "/" },
	{ desktop: true, icon: Receipt, label: "Bet", mobile: true, to: "/bet" },
	{ desktop: true, icon: WalletCards, label: "Wallet", mobile: true, to: "/wallet" },
	{ desktop: true, icon: History, label: "Tickets", mobile: true, to: "/bets" },
	{ desktop: true, icon: Trophy, label: "Results", mobile: false, to: "/draws" },
	{ desktop: true, icon: MessageCircle, label: "Support", mobile: false, to: "/support" },
	{ desktop: false, icon: UserCircle, label: "Profile", mobile: true, to: "/profile" },
] as const;

const desktopNavItems = navItems.filter((item) => item.desktop);
const mobileNavItems = navItems.filter((item) => item.mobile);

const formatAmount = (value: number | null) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

const isActiveNavItem = (pathname: string, to: string) =>
	to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

export function PlayerLayout({
	children,
	player,
	title,
}: {
	children: ReactNode;
	player: PlayerProfile;
	title?: string;
}) {
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const queryClient = useQueryClient();
	const realtime = useRealtimeStatus();

	const signOut = async () => {
		await authClient.signOut();
		queryClient.clear();
		await navigate({ search: { redirect: undefined }, to: "/login" });
	};

	return (
		<div className="min-h-screen text-foreground">
			<header className="player-topbar sticky top-0 z-30">
				<div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
					<div className="flex min-w-0 items-center gap-3">
						<div className="player-brand-mark flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-950">
							<CircleDollarSign className="size-5" />
						</div>
						<div className="min-w-0">
							<div className="truncate text-base font-semibold">OB 2D / 3D</div>
							<div className="hidden truncate text-xs font-medium text-muted-foreground xl:block">
								{title ?? "Player betting"}
							</div>
						</div>
					</div>

					<nav className="player-desktop-nav hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex">
						{desktopNavItems.map((item) => {
							const Icon = item.icon;
							const active = isActiveNavItem(pathname, item.to);

							return (
								<Link
									aria-label={item.label}
									className={[
										"player-nav-link inline-flex h-10 min-w-10 items-center justify-center gap-2 px-3 text-sm font-semibold",
										active ? "player-nav-link-active" : "",
									].join(" ")}
									key={item.to}
									to={item.to}
									title={item.label}
								>
									<Icon className="size-4" />
									<span className="hidden lg:inline">{item.label}</span>
								</Link>
							);
						})}
					</nav>

					<div className="flex shrink-0 items-center gap-2">
						<div className="player-status-chip hidden items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground xl:flex">
							<Activity className="size-4 text-emerald-300" />
							<span>{realtime.label}</span>
						</div>
						<Button size="icon" title="Notifications" type="button" variant="outline">
							<Bell className="size-4" />
						</Button>
						<div className="player-balance-chip rounded-lg px-3 py-2 text-sm font-semibold">
							<span className="hidden text-xs font-medium text-muted-foreground sm:inline">
								Balance
							</span>
							<span className="numeric sm:ml-2">
								{formatAmount(player.walletBalance)}
							</span>
						</div>
						<Link
							aria-label="Open profile"
							className="player-avatar-chip hidden items-center gap-2 rounded-lg px-2 py-1.5 sm:flex"
							to="/profile"
						>
							<span className="flex size-7 items-center justify-center rounded-full bg-emerald-300 text-xs font-bold text-slate-950">
								{player.name?.slice(0, 1).toUpperCase() || "U"}
							</span>
							<ChevronDown className="size-4 text-muted-foreground" />
						</Link>
						<Button
							className="hidden sm:inline-flex"
							onClick={signOut}
							size="icon"
							title="Sign out"
							variant="outline"
						>
							<LogOut className="size-4" />
						</Button>
					</div>
				</div>
			</header>

			<main className="mx-auto max-w-[1440px] px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 md:pb-10 lg:px-8">
				{children}
			</main>

			<nav className="player-mobile-nav fixed inset-x-0 bottom-0 z-40 px-3 py-2 pb-safe md:hidden">
				<div className="player-mobile-nav-inner mx-auto grid max-w-md grid-cols-5 gap-1 p-1">
					{mobileNavItems.map((item) => {
						const Icon = item.icon;
						const active = isActiveNavItem(pathname, item.to);

						return (
							<Link
								aria-label={item.label}
								className={[
									"player-mobile-nav-link flex tap-target flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-semibold",
									active ? "player-mobile-nav-link-active" : "",
								].join(" ")}
								key={item.to}
								to={item.to}
							>
								<Icon className="size-5" />
								<span>{item.label}</span>
							</Link>
						);
					})}
				</div>
			</nav>
		</div>
	);
}
