import {
	Activity,
	Bell,
	CircleDollarSign,
	History,
	Home,
	LogOut,
	MessageCircle,
	Receipt,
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
	{ icon: Home, label: "Home", to: "/" },
	{ icon: Receipt, label: "Bet", to: "/bet" },
	{ icon: WalletCards, label: "Wallet", to: "/wallet" },
	{ icon: History, label: "History", to: "/bets" },
	{ icon: MessageCircle, label: "Support", to: "/support" },
	{ icon: UserCircle, label: "Profile", to: "/profile" },
] as const;

const formatAmount = (value: number | null) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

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
			<header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/72 shadow-[0_1px_0_rgba(255,255,255,0.08)_inset] backdrop-blur-xl">
				<div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
					<div className="flex min-w-0 items-center gap-3">
						<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400 text-slate-950 shadow-[0_12px_30px_rgba(16,185,129,0.22)]">
							<CircleDollarSign className="size-5" />
						</div>
						<div className="min-w-0">
							<div className="truncate text-base font-semibold tracking-[0.02em]">OB 2D</div>
							<div className="truncate text-xs font-medium text-muted-foreground">
								{title ?? "Player betting"}
							</div>
						</div>
					</div>

					<nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex">
						{navItems.map((item) => {
							const Icon = item.icon;
							const active = item.to === pathname;

							return (
								<Link
									aria-label={item.label}
									className={[
										"inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-all",
										active
											? "bg-emerald-400 text-slate-950 shadow-[0_10px_24px_rgba(16,185,129,0.2)]"
											: "bg-white/6 text-muted-foreground hover:-translate-y-0.5 hover:bg-white/10 hover:text-foreground",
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
						<div className="hidden items-center gap-2 rounded-lg border border-white/10 bg-white/7 px-3 py-2 text-xs font-medium text-muted-foreground xl:flex">
							<Activity className="size-4 text-emerald-300" />
							<span>{realtime.label}</span>
						</div>
						<div className="hidden rounded-lg border border-white/10 bg-white/7 px-3 py-2 text-sm font-semibold sm:block">
							{formatAmount(player.walletBalance)}
						</div>
						<Button size="icon" title="Notifications" type="button" variant="outline">
							<Bell className="size-4" />
						</Button>
						<Button onClick={signOut} size="icon" title="Sign out" variant="outline">
							<LogOut className="size-4" />
						</Button>
					</div>
				</div>
			</header>

			<main className="mx-auto max-w-6xl px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 md:pb-10 lg:px-8">
				{children}
			</main>

			<nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-slate-950/84 px-2 py-2 pb-safe shadow-[0_-24px_70px_rgba(0,0,0,0.34)] backdrop-blur-xl md:hidden">
				<div className="mx-auto grid max-w-md grid-cols-6 gap-1">
					{navItems.map((item) => {
						const Icon = item.icon;
						const active = item.to === pathname;

						return (
							<Link
								aria-label={item.label}
								className={[
									"flex tap-target flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-colors",
									active
										? "bg-emerald-400 text-slate-950"
										: "text-muted-foreground hover:bg-white/10 hover:text-foreground",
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
