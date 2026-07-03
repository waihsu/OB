import {
	Activity,
	Bell,
	ChevronDown,
	History,
	Home,
	LogOut,
	MessageCircle,
	Receipt,
	Trophy,
	UserCircle,
	WalletCards,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import obLogo from "@/assets/logo.png";
import { ConfirmActionButton } from "@/components/confirm-action";
import { LanguageSwitcher } from "@/components/language-switcher";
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

const navTranslationKey = (label: (typeof navItems)[number]["label"]) =>
	`navigation.${label.toLowerCase()}`;

function AnimatedAmount({ value }: { value: number | null }) {
	const reduceMotion = useReducedMotion();
	const safeValue = value ?? 0;

	return (
		<span className="numeric inline-grid overflow-hidden">
			<AnimatePresence initial={false} mode="popLayout">
				<motion.span
					animate={{ opacity: 1, y: 0 }}
					exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
					initial={reduceMotion ? false : { opacity: 0, y: 8 }}
					key={safeValue}
					transition={{ damping: 24, stiffness: 360, type: "spring" }}
				>
					{formatAmount(safeValue)}
				</motion.span>
			</AnimatePresence>
		</span>
	);
}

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
	const reduceMotion = useReducedMotion();
	const { t } = useTranslation();
	const navMotionTransition = reduceMotion
		? { duration: 0 }
		: { damping: 28, stiffness: 360, type: "spring" as const };
	const mobileNavMotionTransition = reduceMotion
		? { duration: 0 }
		: { damping: 30, stiffness: 380, type: "spring" as const };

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
						<div className="player-brand-mark flex size-11 shrink-0 items-center justify-center rounded-lg p-1.5">
							<img
								alt=""
								className="size-full object-contain"
								src={obLogo}
							/>
						</div>
						<div className="min-w-0">
							<div className="truncate text-base font-semibold">OB 2D / 3D</div>
							<div className="hidden truncate text-xs font-medium text-muted-foreground xl:block">
								{title ?? t("playerLayout.defaultTitle")}
							</div>
						</div>
					</div>

					<nav className="player-desktop-nav hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex">
						{desktopNavItems.map((item) => {
							const Icon = item.icon;
							const active = isActiveNavItem(pathname, item.to);

							return (
								<Link
									aria-label={t(navTranslationKey(item.label))}
									className={[
										"player-nav-link relative inline-flex h-10 min-w-10 items-center justify-center gap-2 overflow-hidden px-3 text-sm font-semibold",
										active ? "player-nav-link-active" : "",
									].join(" ")}
									key={item.to}
									to={item.to}
									title={t(navTranslationKey(item.label))}
								>
									{active ? (
										<motion.span
											className="player-nav-active-pill"
											layoutId="player-desktop-active-nav"
											transition={navMotionTransition}
										/>
									) : null}
									<Icon className="relative z-10 size-4" />
									<span className="relative z-10 hidden lg:inline">
										{t(navTranslationKey(item.label))}
									</span>
								</Link>
							);
						})}
					</nav>

					<div className="flex shrink-0 items-center gap-2">
						<div className="player-status-chip hidden items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground xl:flex">
							<span className="player-status-dot" data-state={realtime.status} />
							<Activity className="size-4 text-emerald-300" />
							<span>
								{t(
									realtime.status === "connected"
										? "realtime.connected"
										: realtime.status === "connecting"
											? "realtime.connecting"
											: "realtime.offline",
								)}
							</span>
						</div>
						<LanguageSwitcher compact />
						<Button
							size="icon"
							title={t("playerLayout.notifications")}
							type="button"
							variant="outline"
						>
							<Bell className="size-4" />
						</Button>
						<div className="player-balance-chip rounded-lg px-3 py-2 text-sm font-semibold">
							<span className="hidden text-xs font-medium text-muted-foreground sm:inline">
								{t("playerLayout.balance")}
							</span>
							<span className="numeric sm:ml-2">
								<AnimatedAmount value={player.walletBalance} />
							</span>
						</div>
						<Link
							aria-label={t("playerLayout.openProfile")}
							className="player-avatar-chip hidden items-center gap-2 rounded-lg px-2 py-1.5 sm:flex"
							to="/profile"
						>
							<span className="flex size-7 items-center justify-center rounded-full bg-emerald-300 text-xs font-bold text-slate-950">
								{player.name?.slice(0, 1).toUpperCase() || "U"}
							</span>
							<ChevronDown className="size-4 text-muted-foreground" />
						</Link>
						<ConfirmActionButton
							cancelLabel={t("playerLayout.stay")}
							className="hidden sm:inline-flex"
							confirmLabel={t("playerLayout.signOut")}
							description={t("playerLayout.signOutDescription")}
							onConfirm={() => void signOut()}
							size="icon"
							title={t("playerLayout.signOut")}
							variant="outline"
						>
							<LogOut className="size-4" />
						</ConfirmActionButton>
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
								aria-label={t(navTranslationKey(item.label))}
								className={[
									"player-mobile-nav-link relative flex tap-target flex-col items-center justify-center gap-1 overflow-hidden px-2 py-2 text-[11px] font-semibold",
									active ? "player-mobile-nav-link-active" : "",
								].join(" ")}
								key={item.to}
								to={item.to}
							>
								{active ? (
										<motion.span
											className="player-mobile-nav-active-pill"
											layoutId="player-mobile-active-nav"
											transition={mobileNavMotionTransition}
										/>
								) : null}
								<motion.span
									animate={{
										color: active ? "#d1fae5" : "#94a3b8",
										scale: active && !reduceMotion ? 1.08 : 1,
									}}
									className="relative z-10 inline-flex"
									transition={
										reduceMotion
											? { duration: 0 }
											: { damping: 22, stiffness: 320, type: "spring" }
									}
								>
									<Icon className="size-5" />
								</motion.span>
								<span className="relative z-10">
									{t(navTranslationKey(item.label))}
								</span>
							</Link>
						);
					})}
				</div>
			</nav>
		</div>
	);
}
