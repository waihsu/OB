import {
	Activity,
	BadgeCheck,
	ChevronRight,
	KeyRound,
	LifeBuoy,
	LockKeyhole,
	LogOut,
	Mail,
	ShieldCheck,
	UserCircle,
	UserRound,
	WalletCards,
} from "lucide-react";
import { animate, motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmActionButton } from "@/components/confirm-action";
import {
	ListRow,
	SectionCard,
	StatusPill,
} from "@/components/premium";
import { authClient } from "@/entities/auth/auth-client";
import type { PlayerProfile } from "@/entities/operations/types";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { useRealtimeStatus } from "@/shared/realtime/use-player-event-stream";

type ProfileActionTo = "/bets" | "/profile/details" | "/profile/security" | "/support" | "/wallet";

const demoProfile: PlayerProfile = {
	email: "demo@ob.app",
	emailVerified: true,
	name: "Demo Player",
	userId: "demo",
	walletBalance: 50_700,
};

const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

const containerMotion: Variants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.07 } },
};

const cardMotion: Variants = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" } },
};

function AnimatedBalance({ value }: { value: number | null | undefined }) {
	const reduceMotion = useReducedMotion();
	const [displayValue, setDisplayValue] = useState(reduceMotion ? (value ?? 0) : 0);

	useEffect(() => {
		if (reduceMotion) {
			setDisplayValue(value ?? 0);
			return;
		}

		const controls = animate(displayValue, value ?? 0, {
			duration: 0.8,
			ease: "easeOut",
			onUpdate: (latest) => setDisplayValue(latest),
		});

		return () => controls.stop();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [reduceMotion, value]);

	return <span>{formatAmount(Math.round(displayValue))}</span>;
}

function LoadingBar({ className = "" }: { className?: string }) {
	return <div className={`profile-skeleton rounded-full ${className}`} />;
}

function PlayerIdentityCard({
	isLoading,
	player,
	realtimeLabel,
	securityLabel,
	securityStatus,
}: {
	isLoading: boolean;
	player: PlayerProfile;
	realtimeLabel: string;
	securityLabel: string;
	securityStatus: "settled" | "waiting";
}) {
	const { t } = useTranslation();

	return (
		<motion.section
			className="profile-premium-card profile-identity-card p-4 sm:p-6"
			variants={cardMotion}
			whileHover={{ y: -2 }}
		>
			<div className="flex min-w-0 items-start gap-4">
				<div className="profile-avatar">
					<UserCircle className="size-8" />
				</div>
				<div className="min-w-0 flex-1">
					<div className="profile-eyebrow">{t("profile.overview.playerProfile")}</div>
					{isLoading ? (
						<div className="mt-3 grid gap-3">
							<LoadingBar className="h-7 w-48" />
							<LoadingBar className="h-4 w-64 max-w-full" />
						</div>
					) : (
						<>
							<h1 className="mt-2 truncate text-[1.65rem] font-bold leading-tight text-foreground sm:text-[2rem]">
								{player.name}
							</h1>
							<div className="mt-1 truncate text-sm font-medium text-muted-foreground">
								{player.email}
							</div>
						</>
					)}
					<div className="mt-4 flex flex-wrap gap-2">
						<StatusPill label={t("profile.overview.active")} status="open" />
						<StatusPill label={realtimeLabel} status="live" />
						<StatusPill label={securityLabel} status={securityStatus} />
					</div>
				</div>
			</div>
		</motion.section>
	);
}

function WalletHeroCard({
	isLoading,
	value,
}: {
	isLoading: boolean;
	value: number | null | undefined;
}) {
	const { t } = useTranslation();

	return (
		<motion.section
			className="profile-wallet-card p-4 sm:p-6"
			variants={cardMotion}
			whileHover={{ y: -2 }}
		>
			<div className="relative z-10 flex h-full min-h-44 flex-col justify-between gap-8">
				<div className="flex items-start justify-between gap-4">
					<div>
						<div className="profile-eyebrow">{t("profile.overview.walletBalance")}</div>
						<div className="mt-2 text-sm text-emerald-50/72">
							{t("profile.overview.walletDescription")}
						</div>
					</div>
					<div className="profile-wallet-icon">
						<WalletCards className="size-5" />
					</div>
				</div>
				<div>
					{isLoading ? (
						<LoadingBar className="h-10 w-48 bg-white/16" />
					) : (
						<div className="numeric text-[2rem] font-bold leading-none text-white sm:text-[2.5rem]">
							<AnimatedBalance value={value} />
						</div>
					)}
					<div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-50/72">
						<span className="profile-live-dot" aria-hidden="true" />
						{t("profile.overview.secureWallet")}
					</div>
				</div>
				<Link className="profile-wallet-action focus-visible-ring" to="/wallet">
					<span>{t("pageTitles.wallet")}</span>
					<ChevronRight className="size-4" />
				</Link>
			</div>
		</motion.section>
	);
}

function ProfileQuickActions() {
	const { t } = useTranslation();
	const actions: {
		description: string;
		icon: typeof WalletCards;
		label: string;
		to: ProfileActionTo;
		tone: "info" | "success" | "warning";
	}[] = [
		{
			description: t("profile.overview.balanceAndRequests"),
			icon: WalletCards,
			label: t("pageTitles.wallet"),
			to: "/wallet",
			tone: "success",
		},
		{
			description: t("profile.overview.ticketHistory"),
			icon: Activity,
			label: t("pageTitles.bets"),
			to: "/bets",
			tone: "warning",
		},
		{
			description: t("profile.overview.operationsHelpDesk"),
			icon: LifeBuoy,
			label: t("pageTitles.support"),
			to: "/support",
			tone: "info",
		},
	];

	return (
		<motion.section className="profile-quick-actions-grid" variants={cardMotion}>
			{actions.map((action) => {
				const Icon = action.icon;

				return (
					<Link
						className="profile-quick-action focus-visible-ring"
						key={action.to}
						to={action.to}
					>
						<span
							aria-hidden="true"
							className={`premium-icon-box premium-tone-${action.tone}`}
						>
							<Icon className="size-5" />
						</span>
						<span className="min-w-0 flex-1">
							<span className="block truncate text-sm font-semibold text-foreground">
								{action.label}
							</span>
							<span className="mt-1 block truncate text-xs font-medium text-muted-foreground">
								{action.description}
							</span>
						</span>
						<ChevronRight className="size-4 shrink-0 text-muted-foreground" />
					</Link>
				);
			})}
		</motion.section>
	);
}

function ProfileRowLink({
	description,
	icon,
	label,
	to,
	tone,
}: {
	description: string;
	icon: Parameters<typeof ListRow>[0]["icon"];
	label: string;
	to: ProfileActionTo;
	tone?: Parameters<typeof ListRow>[0]["tone"];
}) {
	return (
		<Link className="block focus-visible-ring" to={to}>
			<ListRow icon={icon} navigable subtitle={description} title={label} tone={tone} />
		</Link>
	);
}

function ProfileErrorState({ onRetry }: { onRetry: () => void }) {
	const { t } = useTranslation();

	return (
		<SectionCard eyebrow={t("profile.common.account")} title={t("profile.overview.profileUnavailable")}>
			<div className="p-4 sm:p-6">
				<ListRow
					icon={ShieldCheck}
					subtitle={t("profile.overview.unableToLoadDescription")}
					title={t("profile.overview.unableToLoad")}
					tone="warning"
					trailing={
						<button
							className="premium-secondary-cta h-10 px-4 text-sm font-semibold focus-visible-ring"
							onClick={onRetry}
							type="button"
						>
							{t("profile.overview.retry")}
						</button>
					}
				/>
			</div>
		</SectionCard>
	);
}

export function ProfilePage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const realtime = useRealtimeStatus();
	const [isSigningOut, setIsSigningOut] = useState(false);
	const { t } = useTranslation();
	const player = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
	});
	const security = useQuery({
		queryFn: operationsApi.getSecuritySummary,
		queryKey: queryKeys.security(),
	});
	const profile = player.data ?? demoProfile;
	const isLoading = player.isLoading;
	const securityLabel = security.isPending
		? t("profile.common.loading")
		: security.data?.emailVerified
			? t("profile.security.verified")
			: security.isError
				? t("profile.overview.protected")
				: t("profile.security.notVerified");
	const securityStatus = security.data?.emailVerified ? "settled" : "waiting";
	const overviewRows = useMemo(
		() => [
			{ icon: Mail, label: t("profile.overview.email"), tone: "info" as const, value: profile.email },
			{
				icon: WalletCards,
				label: t("pageTitles.wallet"),
				tone: "success" as const,
				value: formatAmount(profile.walletBalance),
			},
			{ icon: Activity, label: t("profile.overview.realtime"), tone: "default" as const, value: realtime.label },
			{ icon: BadgeCheck, label: t("profile.overview.accountStatus"), tone: "success" as const, value: t("profile.overview.active") },
			{
				icon: LockKeyhole,
				label: t("pageTitles.security"),
				tone: "warning" as const,
				value: securityLabel,
			},
		],
		[profile.email, profile.walletBalance, realtime.label, securityLabel, t],
	);

	const signOut = async () => {
		setIsSigningOut(true);
		try {
			await authClient.signOut();
			queryClient.clear();
			await navigate({ search: { redirect: undefined }, to: "/login" });
		} finally {
			setIsSigningOut(false);
		}
	};

	return (
		<motion.div
			animate="show"
			className="profile-page-shell grid gap-4 pb-3 sm:gap-5 sm:pb-0"
			initial="hidden"
			variants={containerMotion}
		>
			<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.42fr)]">
				<PlayerIdentityCard
					isLoading={isLoading}
					player={profile}
					realtimeLabel={realtime.label}
					securityLabel={securityLabel}
					securityStatus={securityStatus}
				/>
				<WalletHeroCard isLoading={isLoading} value={profile.walletBalance} />
			</div>

			<ProfileQuickActions />

			{player.isError ? <ProfileErrorState onRetry={() => void player.refetch()} /> : null}

			<section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(340px,0.42fr)]">
				<SectionCard eyebrow={t("profile.common.account")} title={t("profile.overview.overview")}>
					{overviewRows.map((row) => (
						<ListRow
							icon={row.icon}
							key={row.label}
							subtitle={isLoading ? <LoadingBar className="h-3.5 w-44 max-w-full" /> : row.value}
							title={row.label}
							tone={row.tone}
						/>
					))}
				</SectionCard>

				<div className="grid gap-4">
					<SectionCard eyebrow={t("profile.overview.manage")} title={t("profile.overview.accountSettings")}>
						<ProfileRowLink
							description={t("profile.overview.nameAndRecord")}
							icon={UserRound}
							label={t("pageTitles.profileDetails")}
							to="/profile/details"
							tone="info"
						/>
						<ProfileRowLink
							description={t("profile.overview.securityDescription")}
							icon={KeyRound}
							label={t("pageTitles.security")}
							to="/profile/security"
							tone="warning"
						/>
					</SectionCard>

					<SectionCard eyebrow={t("profile.overview.activity")} title={t("profile.overview.walletAndHelp")}>
						<ProfileRowLink
							description={t("profile.overview.balanceAndRequests")}
							icon={WalletCards}
							label={t("pageTitles.wallet")}
							to="/wallet"
							tone="success"
						/>
						<ProfileRowLink
							description={t("profile.overview.ticketHistory")}
							icon={Activity}
							label={t("profile.overview.bets")}
							to="/bets"
						/>
						<ProfileRowLink
							description={t("profile.overview.operationsHelpDesk")}
							icon={LifeBuoy}
							label={t("pageTitles.support")}
							to="/support"
							tone="info"
						/>
						<div className="border-t border-white/10 p-4 sm:p-6">
							<div className="mb-3 text-sm font-medium text-muted-foreground">
								{t("profile.overview.signOutHint")}
							</div>
							<ConfirmActionButton
								cancelLabel={t("playerLayout.stay")}
								className="h-11 w-full justify-between"
								confirmLabel={t("playerLayout.signOut")}
								description={t("playerLayout.signOutDescription")}
								isBusy={isSigningOut}
								onConfirm={() => void signOut()}
								title={t("playerLayout.signOut")}
								variant="outline"
							>
								<span>{t("playerLayout.signOut")}</span>
								<LogOut className="size-4" />
							</ConfirmActionButton>
						</div>
					</SectionCard>
				</div>
			</section>
		</motion.div>
	);
}
