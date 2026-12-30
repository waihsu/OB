import {
	History,
	HelpCircle,
	Home,
	Info,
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
import { brand } from "@/app/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { PlayerProfileMenu } from "@/components/player-profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { authClient } from "@/entities/auth/auth-client";
import type { PlayerProfile } from "@/entities/operations/types";

const navItems = [
	{ desktop: true, icon: Home, label: "Home", mobile: true, to: "/" },
	{ desktop: true, icon: History, label: "Tickets", mobile: true, to: "/bets" },
	{ desktop: true, icon: Receipt, label: "Bet", mobile: true, to: "/bet" },
	{ desktop: true, icon: WalletCards, label: "Wallet", mobile: true, to: "/wallet" },
	{ desktop: true, icon: Trophy, label: "Results", mobile: false, to: "/draws" },
	{ desktop: true, icon: Info, label: "About", mobile: false, to: "/about" },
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

const mobileNavTranslationKey = (label: (typeof navItems)[number]["label"]) =>
	`mobileNavigation.${label.toLowerCase()}`;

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
	const isSupportRoute = pathname === "/support";
	const isBetRoute = pathname === "/bet";
	const queryClient = useQueryClient();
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
		<div
			className={[
				"player-app-shell min-h-screen text-foreground",
				isSupportRoute ? "player-app-shell-support" : "",
			].join(" ")}
		>
			<a className="player-skip-link" href="#player-main-content">
				{t("actions.skipToContent")}
			</a>
			<header className="player-topbar sticky top-0 z-30">
				<div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
					<div className="flex min-w-0 items-center gap-3">
						<div className="player-brand-mark flex size-11 shrink-0 items-center justify-center rounded-[18px] p-1.5">
							<img
								alt=""
								className="size-full object-contain"
								src={brand.logo}
							/>
						</div>
						<div className="min-w-0">
							<div className="truncate text-sm font-semibold sm:text-base">
								{brand.name}
							</div>
							<div className="hidden truncate text-xs font-medium text-muted-foreground xl:block">
								{title ?? t("playerLayout.defaultTitle")}
							</div>
							<div className="hidden text-xs font-semibold text-muted-foreground sm:block xl:hidden">
								{t("playerLayout.productType")}
							</div>
						</div>
					</div>

					<nav
						aria-label={t("navigation.primary")}
						className="player-desktop-nav hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex"
					>
						{desktopNavItems.map((item) => {
							const Icon = item.icon;
							const active = isActiveNavItem(pathname, item.to);
							const label = t(navTranslationKey(item.label));

							return (
								<Link
									aria-current={active ? "page" : undefined}
									aria-label={label}
									className={[
										"player-nav-link relative inline-flex h-10 min-w-10 items-center justify-center gap-2 overflow-hidden px-3 text-sm font-semibold",
										active ? "player-nav-link-active" : "",
									].join(" ")}
									data-tooltip={label}
									key={item.to}
									to={item.to}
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
										{label}
									</span>
								</Link>
							);
						})}
					</nav>

					<div className="flex shrink-0 items-center gap-2">
						<Link
							aria-label={t("playerLayout.openHelp")}
							className="player-help-link hidden size-11 items-center justify-center rounded-[14px] border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
							to="/support"
						>
							<HelpCircle aria-hidden="true" className="size-5" />
						</Link>
						<ThemeToggle compact />
						<LanguageSwitcher compact />
						<Link
							aria-label={t("playerLayout.openWallet")}
							className="player-balance-chip player-balance-link inline-flex min-w-0 items-center rounded-lg px-2.5 py-2 text-sm font-semibold sm:px-3"
							to="/wallet"
						>
							<WalletCards aria-hidden="true" className="mr-1.5 size-3.5 text-muted-foreground sm:hidden" />
							<span className="hidden text-xs font-medium text-muted-foreground sm:inline">
								{t("playerLayout.balance")}
							</span>
							<span className="numeric block truncate sm:ml-2 sm:inline">
								<AnimatedAmount value={player.walletBalance} />
							</span>
						</Link>
						<PlayerProfileMenu
							onSignOut={() => void signOut()}
							player={player}
						/>
					</div>
				</div>
			</header>

			<main
				id="player-main-content"
				className={[
					"player-app-main mx-auto max-w-[1200px] px-4 pt-4 sm:px-6 lg:px-8",
					isBetRoute ? "pb-[calc(10.5rem+env(safe-area-inset-bottom))] lg:pb-10" : "pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:pb-10",
					isSupportRoute ? "player-app-main-support" : "",
				].join(" ")}
			>
				{children}
			</main>

			<nav
				aria-label={t("navigation.primary")}
				className="player-mobile-nav fixed inset-x-0 bottom-0 z-40 px-3 py-2 pb-safe lg:hidden"
			>
				<div className="player-mobile-nav-inner mx-auto grid max-w-md grid-cols-5 gap-1 p-1">
					{mobileNavItems.map((item) => {
						const Icon = item.icon;
						const active = isActiveNavItem(pathname, item.to);
						const label = t(mobileNavTranslationKey(item.label));

						return (
							<Link
								aria-current={active ? "page" : undefined}
								aria-label={label}
								className={[
									"player-mobile-nav-link relative flex min-w-0 tap-target flex-col items-center justify-center gap-1 overflow-visible px-1 py-2 text-xs font-semibold",
									item.to === "/bet" ? "player-mobile-nav-link-bet" : "",
									active ? "player-mobile-nav-link-active" : "",
								].join(" ")}
								key={item.to}
								to={item.to}
							>
								{active && item.to !== "/bet" ? (
									<motion.span
										className="player-mobile-nav-active-pill"
										layoutId="player-mobile-active-nav"
										transition={mobileNavMotionTransition}
									/>
								) : null}
								{item.to === "/bet" ? (
									<span className="player-mobile-nav-bet-button">
										<Icon aria-hidden="true" className="size-6" />
									</span>
								) : (
									<motion.span
										animate={{ scale: active && !reduceMotion ? 1.08 : 1 }}
										className="relative z-10 inline-flex"
										transition={
											reduceMotion
											? { duration: 0 }
											: { damping: 22, stiffness: 320, type: "spring" }
										}
									>
										<Icon className="size-5" />
									</motion.span>
								)}
								<span className="relative z-10">{label}</span>
							</Link>
						);
					})}
				</div>
			</nav>
		</div>
	);
}
