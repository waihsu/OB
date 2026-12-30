import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	BadgeDollarSign,
	ChevronDown,
	Clock3,
	Dices,
	Gift,
	RefreshCcw,
	ShieldCheck,
	TicketCheck,
	Trophy,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { useEffect, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { Bet, Draw, ThaiStockLive } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import {
	formatAmount,
	isBettableDraw,
	getResultTime,
} from "../utils/home-formatters";

const isResultNumber = (value: string) => /^\d{2,3}$/.test(value);

const getLocaleTag = (language?: string) => language?.startsWith("my") ? "my-MM" : "en-US";

const formatCheckedTime = (value: number | undefined, language?: string) => {
	if (!value) {
		return "--";
	}

	return new Intl.DateTimeFormat(getLocaleTag(language), {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(value);
};

const formatLocalizedInteger = (value: number, language?: string, minimumIntegerDigits = 1) =>
	new Intl.NumberFormat(getLocaleTag(language), {
		minimumIntegerDigits,
		useGrouping: false,
	}).format(value);

const formatLiveSourceTime = (value?: string, language?: string) => {
	if (!value) {
		return "--";
	}

	const [, timePart] = value.split(" ");
	return (timePart ?? value).replace(/\d+/g, (part) =>
		formatLocalizedInteger(Number(part), language, 2),
	);
};

const formatShortTime = (value: string, language?: string) =>
	new Intl.DateTimeFormat(getLocaleTag(language), {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(new Date(value));

const formatMyanmarClockTime = (value: number, language?: string) =>
	new Intl.DateTimeFormat(getLocaleTag(language), {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(value);

const sectionMotion: Variants = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0 },
};

const URGENT_THRESHOLD_MS = 5 * 60 * 1000;

const formatClock = (closeAt: string | undefined, language?: string) => {
	if (!closeAt) {
		return { full: "--", major: "--", isUrgent: false, isClosed: true, hours: 0, minutes: 0, seconds: 0 };
	}

	const remainingMs = Math.max(0, Date.parse(closeAt) - Date.now());
	const totalSeconds = Math.floor(remainingMs / 1000);
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const isClosed = remainingMs <= 0;
	const isUrgent = !isClosed && remainingMs <= URGENT_THRESHOLD_MS;

	if (hours > 0) {
		return {
			full: `${formatLocalizedInteger(hours, language, 2)}:${formatLocalizedInteger(minutes, language, 2)}:${formatLocalizedInteger(seconds, language, 2)}`,
			major: `${formatLocalizedInteger(hours, language, 2)}:${formatLocalizedInteger(minutes, language, 2)}`,
			isUrgent,
			isClosed,
			hours,
			minutes,
			seconds,
		};
	}

	return {
		full: `${formatLocalizedInteger(minutes, language, 2)}:${formatLocalizedInteger(seconds, language, 2)}`,
		major: `${formatLocalizedInteger(minutes, language, 2)}:${formatLocalizedInteger(seconds, language, 2)}`,
		isUrgent,
		isClosed,
		hours: 0,
		minutes,
		seconds,
	};
};

function useCountdown(closeAt?: string) {
	const { i18n, t } = useTranslation();
	const [now, setNow] = useState(Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1000);

		return () => window.clearInterval(timer);
	}, []);

	return useMemo(() => {
		void now;
		const countdown = formatClock(closeAt, i18n.resolvedLanguage);
		const srLabel = !closeAt
			? t("home.live.countdownNoMarket")
			: countdown.isClosed
				? t("home.live.countdownClosed")
				: countdown.hours > 0
					? t(countdown.hours === 1 ? "home.live.countdownOneHour" : "home.live.countdownHours", {
							hours: countdown.hours,
							minutes: countdown.minutes,
						})
					: t(countdown.minutes === 1 ? "home.live.countdownOneMinute" : "home.live.countdownMinutes", {
							minutes: countdown.minutes,
							seconds: countdown.seconds,
						});

		return { ...countdown, srLabel };
	}, [closeAt, i18n.resolvedLanguage, now, t]);
}

function useLiveMyanmarTime(language?: string) {
	const [now, setNow] = useState(Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1000);

		return () => window.clearInterval(timer);
	}, []);

	return useMemo(() => formatMyanmarClockTime(now, language), [language, now]);
}

function LiveDigit({
	digit,
	index,
	prefersReducedMotion,
}: {
	digit: string;
	index: number;
	prefersReducedMotion: boolean | null;
}) {
	return (
		<span className="ob-live-digit-card">
			<AnimatePresence initial={false} mode="popLayout">
				<motion.span
					animate={
						prefersReducedMotion
							? { opacity: 1, rotateX: 0, y: 0 }
							: {
								opacity: [1, 0.8, 1],
								rotateX: [0, 0, 0],
								y: [0, -3, 0],
							}
					}
					className="ob-live-digit-glyph"
					exit={
						prefersReducedMotion
							? { opacity: 0 }
							: { opacity: 0, rotateX: 42, y: -16 }
					}
					initial={
						prefersReducedMotion
							? { opacity: 1 }
							: { opacity: 0, rotateX: -42, y: 16 }
					}
					key={`${index}-${digit}`}
				transition={{
					delay: prefersReducedMotion ? 0 : index * 0.08,
					duration: prefersReducedMotion ? 0 : 0.24,
					ease: "easeOut",
				}}
				>
					{digit}
				</motion.span>
			</AnimatePresence>
		</span>
	);
}

function SidebarSection({
	children,
	title,
	to,
}: {
	children: ReactNode;
	title: string;
	to: string;
}) {
	const { t } = useTranslation();

	return (
		<motion.section
			className="premium-side-card p-4"
			initial="hidden"
			transition={{ duration: 0.28 }}
			variants={sectionMotion}
			whileInView="show"
			viewport={{ once: true, margin: "-80px" }}
		>
			<div className="mb-3 flex items-center justify-between gap-3">
				<h3 className="text-sm font-semibold text-foreground">{title}</h3>
				<Link
					aria-label={t("home.aria.viewAll", { title })}
					className="rounded text-xs font-semibold text-emerald-300 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
					to={to}
				>
					{t("home.actions.viewAll")}
				</Link>
			</div>
			{children}
		</motion.section>
	);
}

function MarketDetails({
	liveMyanmarTime,
	sourceUpdatedAt,
	thaiLive,
}: {
	liveMyanmarTime: string;
	sourceUpdatedAt: string;
	thaiLive?: ThaiStockLive["live"];
}) {
	const { t } = useTranslation();

	return (
		<div className="ob-market-details">
			<div>
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.set")}</span>
				<strong className="live-metric-value numeric mt-2 block text-2xl text-foreground">
					{thaiLive?.set ?? "--"}
				</strong>
			</div>
			<div>
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.value")}</span>
				<strong className="live-metric-value numeric mt-2 block text-2xl text-foreground">
					{thaiLive?.value ?? "--"}
				</strong>
			</div>
			<div>
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.sourceTime")}</span>
				<strong className="live-metric-value mt-2 block text-lg text-foreground">
					{sourceUpdatedAt}
				</strong>
			</div>
			<div>
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.currentTime")}</span>
				<strong className="live-metric-value mt-2 block text-lg text-foreground">
					{liveMyanmarTime}
				</strong>
			</div>
		</div>
	);
}

function CurrentRoundCard({
	nextDraw,
	openDraws,
	thaiStockLive,
	thaiStockLiveRefreshing,
	thaiStockLiveUpdatedAt,
	thaiStockLiveError,
}: {
	nextDraw?: Draw;
	openDraws: Draw[];
	thaiStockLive?: ThaiStockLive;
	thaiStockLiveRefreshing?: boolean;
	thaiStockLiveUpdatedAt?: number;
	thaiStockLiveError?: boolean;
}) {
	const { i18n, t } = useTranslation();
	const [selectedMarketId, setSelectedMarketId] = useState(nextDraw?.id ?? "");
	const [showAllMarkets, setShowAllMarkets] = useState(false);
	const marketTypeHintId = useId();

	useEffect(() => {
		if (openDraws.some((draw) => draw.id === selectedMarketId)) {
			return;
		}

		setSelectedMarketId(nextDraw?.id ?? "");
	}, [nextDraw?.id, openDraws, selectedMarketId]);

	const activeDraw = openDraws.find((draw) => draw.id === selectedMarketId) ?? nextDraw;
	const hasOpenMarket = Boolean(activeDraw && isBettableDraw(activeDraw));
	const countdown = useCountdown(activeDraw?.closeAt);
	const gameLabel = activeDraw?.gameType === "three_d" ? "3D" : "2D";
	const activeDrawName = activeDraw?.name.startsWith(`${gameLabel} `)
		? activeDraw.name.slice(gameLabel.length + 1)
		: activeDraw?.name;
	const thaiLive = thaiStockLive?.live;
	const hasLiveTwod = Boolean(thaiLive?.twod && isResultNumber(thaiLive.twod));
	const liveTwod = hasLiveTwod ? thaiLive?.twod ?? "--" : "--";
	const liveDataIsStale = Boolean(thaiStockLiveError) ||
		!thaiStockLiveUpdatedAt ||
		Date.now() - thaiStockLiveUpdatedAt > 90_000;
	const feedStatus = !hasLiveTwod
		? thaiStockLiveRefreshing ? "syncing" : "unavailable"
		: liveDataIsStale
			? "stale"
			: thaiStockLiveRefreshing
				? "syncing"
				: "live";
	const liveDigits = liveTwod.padStart(2, "-").slice(-2).split("");
	const sourceUpdatedAt = formatLiveSourceTime(thaiLive?.time, i18n.resolvedLanguage);
	const checkedAt = formatCheckedTime(thaiStockLiveUpdatedAt, i18n.resolvedLanguage);
	const liveMyanmarTime = useLiveMyanmarTime(i18n.resolvedLanguage);
	const prefersReducedMotion = useReducedMotion();
	const betSearch = activeDraw
		? { drawId: activeDraw.id, gameType: activeDraw.gameType }
		: {};
	const previewMarkets = openDraws.slice(0, 3);
	const visibleMarkets = showAllMarkets
		? openDraws
		: activeDraw && !previewMarkets.some((draw) => draw.id === activeDraw.id)
			? [...previewMarkets, activeDraw]
			: previewMarkets;
	const hiddenMarketCount = Math.max(0, openDraws.length - visibleMarkets.length);

	return (
		<motion.section
			className="ob-current-round"
			initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.992, y: 10 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: "easeOut" }}
		>
			<div className="ob-home-market-shell">
				<div className="ob-market-card">
					<div className="grid gap-5 lg:grid-cols-[minmax(0,0.78fr)_minmax(320px,1fr)] lg:items-center">
						<div className="min-w-0">
						<div className="ob-market-topline">
							<strong className="ob-market-game-badge">2D</strong>
							<span className="ob-market-live-state" data-state={feedStatus} role="status">
									<span aria-hidden="true" />
								{t(`home.live.feedStatus.${feedStatus}`)}
								</span>
							</div>
							<motion.div
								animate={{ opacity: 1, rotateX: 0, y: 0 }}
								aria-label={hasLiveTwod ? liveTwod : t("home.live.liveUnavailable")}
								aria-live="polite"
								className="ob-live-number-wrap"
								initial={prefersReducedMotion ? false : { opacity: 0, rotateX: -24, y: 12 }}
								transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: "easeOut" }}
							>
								{hasLiveTwod ? (
									<div className="ob-live-digit-rack numeric">
										{liveDigits.map((digit, index) => (
											<LiveDigit
												digit={digit}
												index={index}
												key={index}
												prefersReducedMotion={prefersReducedMotion}
											/>
										))}
									</div>
								) : (
									<div className="ob-live-unavailable">
										<span>{t("home.live.waitingForFeed")}</span>
										<strong>{t("home.live.liveUnavailable")}</strong>
									</div>
								)}
							</motion.div>
						</div>
						<div className="ob-market-details-desktop">
							<MarketDetails
								liveMyanmarTime={liveMyanmarTime}
								sourceUpdatedAt={sourceUpdatedAt}
								thaiLive={thaiLive}
							/>
						</div>
					</div>

					<div className="ob-market-action">
						<div className="ob-market-countdown">
							<span>{hasOpenMarket ? t("home.live.bettingClosesFor") : t("home.live.bettingStatus")}</span>
							<strong className="ob-market-name">
								{activeDraw && hasOpenMarket
									? `${gameLabel} · ${activeDrawName}`
									: t("home.live.bettingClosed")}
							</strong>
							{activeDraw && hasOpenMarket ? (
								<strong
									aria-label={countdown.srLabel}
									className={countdown.isUrgent ? "home-countdown-urgent-text numeric" : "numeric"}
								>
									{countdown.full}
								</strong>
							) : null}
						</div>
						{hasOpenMarket ? (
							<Link
								className="ob-market-cta focus-visible-ring"
								search={betSearch}
								to="/bet"
							>
								<span>{t("home.actions.betNow")}</span>
								<ArrowRight className="size-4" />
							</Link>
						) : (
							<Link className="ob-market-cta focus-visible-ring" to="/draws">
								<span>{t("home.actions.viewResults")}</span>
								<ArrowRight className="size-4" />
							</Link>
						)}
						{openDraws.length > 1 ? (
							<div className="ob-market-picker">
								<div className="ob-market-picker-heading">
									<span>{t("home.live.openMarkets", { count: openDraws.length })}</span>
									{showAllMarkets || hiddenMarketCount > 0 ? (
										<button
											aria-expanded={showAllMarkets}
											className="ob-market-picker-toggle"
											onClick={() => setShowAllMarkets((shown) => !shown)}
											type="button"
										>
											{showAllMarkets
												? t("home.live.showFewerMarkets")
												: t("home.live.showAllMarkets", { count: hiddenMarketCount })}
										</button>
									) : null}
								</div>
								<p className="ob-market-type-hint" id={marketTypeHintId}>{t("home.live.gameTypeHint")}</p>
								<div className="ob-market-picker-list">
									{visibleMarkets.map((draw) => {
										const drawGameLabel = draw.gameType === "three_d" ? "3D" : "2D";
										const isSelected = draw.id === activeDraw?.id;

										return (
											<button
												aria-pressed={isSelected}
											aria-describedby={marketTypeHintId}
												aria-label={t("home.live.marketOption", {
													game: t(`home.live.gameType.${draw.gameType}`),
													name: draw.name,
												})}
												className={isSelected ? "is-selected" : undefined}
												key={draw.id}
												onClick={() => setSelectedMarketId(draw.id)}
												type="button"
											>
												<span>{drawGameLabel}</span>
								<strong>{draw.name.startsWith(`${drawGameLabel} `)
									? draw.name.slice(drawGameLabel.length + 1)
									: draw.name}</strong>
											</button>
										);
									})}
								</div>
							</div>
						) : null}
					</div>

					<details className="ob-market-details-disclosure">
						<summary>
							<span>{t("home.live.marketDetails")}</span>
							<ChevronDown className="size-4" aria-hidden="true" />
						</summary>
						<div className="ob-market-details-body">
							<MarketDetails
								liveMyanmarTime={liveMyanmarTime}
								sourceUpdatedAt={sourceUpdatedAt}
								thaiLive={thaiLive}
							/>
						</div>
					</details>

					<motion.div
						animate="show"
						className="ob-market-sync"
						initial="hidden"
						transition={{ delay: 0.3, duration: 0.34 }}
						variants={sectionMotion}
					>
						<Clock3 className="size-3.5" />
						<div className="min-w-0 flex-1">
							<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
								<span>{t("home.live.source")}</span>
								<span className="text-muted-foreground">
									{t("home.live.lastChecked", { time: checkedAt })}
								</span>
							</div>
							<div className="ob-live-refresh-meter" aria-hidden="true">
								<span className={prefersReducedMotion ? "reduced-motion" : undefined} />
							</div>
						</div>
					</motion.div>
				</div>
			</div>
		</motion.section>
	);
}

function StatsGrid({
	summary,
	wonBetCount,
}: {
	summary?: { pendingStake: number; potentialPayout: number; todayTicketCount: number; wonTicketCount: number };
	wonBetCount: number;
}) {
	const { t } = useTranslation();
	const stats = [
		{ icon: Dices, label: t("home.stats.todaysTickets"), stat: "tickets", value: formatAmount(summary?.todayTicketCount ?? 0) },
		{ icon: BadgeDollarSign, label: t("home.stats.pendingStake"), stat: "stake", value: formatAmount(summary?.pendingStake ?? 0) },
		{ icon: Gift, label: t("home.stats.potentialPayout"), stat: "payout", value: formatAmount(summary?.potentialPayout ?? 0) },
		{ icon: ShieldCheck, label: t("home.stats.wins"), stat: "wins", value: formatAmount(wonBetCount) },
	];

	return (
		<motion.ul
			animate="show"
			aria-label={t("home.stats.accountSummary")}
			className="stats-panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
			initial="hidden"
			transition={{ delay: 0.14, duration: 0.32 }}
			variants={sectionMotion}
		>
			{stats.map((stat) => {
				const Icon = stat.icon;

				return (
					<li className="stat-item" key={stat.label}>
						<div className="stat-icon" data-stat={stat.stat} aria-hidden="true">
							<Icon className="size-5" />
						</div>
						<div>
							<div className="text-xs text-muted-foreground">{stat.label}</div>
							<div className="numeric mt-1 text-xl font-semibold text-foreground">
								{stat.value}
							</div>
						</div>
					</li>
				);
			})}
		</motion.ul>
	);
}

function TicketsList({
	drawsById,
	isAvailable,
	pendingBets,
}: {
	drawsById: Map<string, Draw>;
	isAvailable: boolean;
	pendingBets: Bet[];
}) {
	const { t } = useTranslation();

	if (!isAvailable) {
		return <div className="empty-premium-row" role="status">{t("home.state.sectionUnavailable")}</div>;
	}

	if (pendingBets.length === 0) {
		return <div className="empty-premium-row">{t("home.empty.noPendingTickets")}</div>;
	}

	return (
		<ul className="space-y-3">
			{pendingBets.slice(0, 3).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<li className="ticket-premium-row ticket-receipt-row" key={bet.id}>
						<div className="ticket-receipt-top">
							<div className="ticket-receipt-icon" aria-hidden="true">
								<TicketCheck className="size-4" />
							</div>
							<div className="min-w-0 flex-1">
								<div className="truncate text-sm font-semibold">
									{draw?.name ?? t("home.empty.drawUnavailable")}
								</div>
								<div className="ticket-receipt-meta">
									<span>{t("home.ticket.stake")} <strong className="numeric">{formatAmount(bet.amount)}</strong></span>
									<span>{t("home.ticket.odds")} <strong className="numeric">{bet.odds}x</strong></span>
								</div>
							</div>
							<StatusBadge status={bet.status} />
						</div>
						<div className="ticket-receipt-bottom">
							<div>
								<span>{t("home.ticket.number")}</span>
								<strong className="numeric ticket-receipt-number">{bet.number}</strong>
							</div>
							<div>
								<span>{t("home.ticket.payout")}</span>
								<strong className="numeric">{formatAmount(bet.payout)}</strong>
							</div>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

function ResultsStrip({ recentResults }: { recentResults: Draw[] }) {
	const { i18n, t } = useTranslation();
	const language = i18n.resolvedLanguage ?? i18n.language;

	if (recentResults.length === 0) {
		return <div className="empty-premium-row">{t("home.empty.noResults")}</div>;
	}

	return (
		<ul className="result-scoreboard-grid">
			{recentResults.slice(0, 2).map((draw) => (
				<li className="result-tile result-scoreboard-tile" key={draw.id}>
					<div className="result-scoreboard-head">
						<span>{draw.gameType === "three_d" ? "3D" : "2D"}</span>
						<Trophy className="size-3.5" aria-hidden="true" />
					</div>
					<div className="numeric result-scoreboard-number">{draw.result ?? "--"}</div>
					<div className="result-scoreboard-time">
					{formatShortTime(getResultTime(draw), language)}
					</div>
				</li>
			))}
		</ul>
	);
}

export function PremiumDashboard({
	drawsById,
	isPartialData = false,
	isError = false,
	isLoading = false,
	nextDraw,
	onRetry,
	openDraws,
	pendingBetsAvailable = true,
	pendingBets,
	recentResults,
	summary,
	thaiStockLive,
	thaiStockLiveRefreshing,
	thaiStockLiveUpdatedAt,
	thaiStockLiveError,
	wonBetCount,
}: {
	drawsById: Map<string, Draw>;
	isPartialData?: boolean;
	isError?: boolean;
	isLoading?: boolean;
	nextDraw?: Draw;
	onRetry?: () => void;
	openDraws: Draw[];
	pendingBetsAvailable?: boolean;
	pendingBets: Bet[];
	recentResults: Draw[];
	summary?: { pendingStake: number; potentialPayout: number; todayTicketCount: number; wonTicketCount: number };
	thaiStockLive?: ThaiStockLive;
	thaiStockLiveRefreshing?: boolean;
	thaiStockLiveUpdatedAt?: number;
	thaiStockLiveError?: boolean;
	wonBetCount: number;
}) {
	const { t } = useTranslation();

	if (isLoading) {
		return <HomeDashboardSkeleton />;
	}

	if (isError) {
		return <HomeDashboardError onRetry={onRetry} />;
	}

	return (
		<>
			<header className="ob-home-page-heading">
				<div>
					<p>{t("home.live.kicker")}</p>
					<h1>{t("home.pageTitle")}</h1>
				</div>
				<p>{t("home.live.description")}</p>
			</header>
			{isPartialData ? (
				<div className="home-dashboard-partial" role="status">
					<p>{t("home.state.partialDescription")}</p>
					{onRetry ? (
						<Button onClick={onRetry} size="sm" type="button" variant="outline">
							{t("home.state.retry")}
						</Button>
					) : null}
				</div>
			) : null}
			<div className="home-dashboard-layout">
				<div className="home-dashboard-primary">
					<CurrentRoundCard
						nextDraw={nextDraw}
						openDraws={openDraws}
						thaiStockLive={thaiStockLive}
						thaiStockLiveRefreshing={thaiStockLiveRefreshing}
						thaiStockLiveUpdatedAt={thaiStockLiveUpdatedAt}
						thaiStockLiveError={thaiStockLiveError}
					/>
					{summary ? <StatsGrid summary={summary} wonBetCount={wonBetCount} /> : null}
				</div>

				<div className="home-dashboard-secondary">
					<SidebarSection title={t("home.sections.myTickets")} to="/bets">
						<TicketsList
							drawsById={drawsById}
							isAvailable={pendingBetsAvailable}
							pendingBets={pendingBets}
						/>
					</SidebarSection>
					<SidebarSection title={t("home.sections.recentResults")} to="/draws">
						<ResultsStrip recentResults={recentResults} />
					</SidebarSection>
				</div>
			</div>
		</>
	);
}

function HomeLoadingLine({ className = "" }: { className?: string }) {
	return <span aria-hidden="true" className={`home-dashboard-loading-line ${className}`} />;
}

function HomeDashboardSkeleton() {
	return (
		<div aria-busy="true" aria-label="Loading dashboard" className="home-dashboard-loading">
			<div className="home-dashboard-loading-main">
				<HomeLoadingLine className="home-dashboard-loading-title" />
				<div className="home-dashboard-loading-number">
					<HomeLoadingLine />
					<HomeLoadingLine />
				</div>
				<div className="home-dashboard-loading-stats">
					<HomeLoadingLine />
					<HomeLoadingLine />
					<HomeLoadingLine />
					<HomeLoadingLine />
				</div>
			</div>
			<div className="home-dashboard-loading-timeline">
				<HomeLoadingLine className="home-dashboard-loading-title" />
				<HomeLoadingLine />
				<HomeLoadingLine />
				<HomeLoadingLine />
			</div>
			<div className="home-dashboard-loading-side">
				<HomeLoadingLine />
				<HomeLoadingLine />
				<HomeLoadingLine />
			</div>
		</div>
	);
}

function HomeDashboardError({ onRetry }: { onRetry?: () => void }) {
	const { t } = useTranslation();

	return (
		<section className="home-dashboard-error" role="alert">
			<div>
				<h1>{t("home.state.title")}</h1>
				<p>{t("home.state.description")}</p>
			</div>
			{onRetry ? (
				<Button className="gap-2" onClick={onRetry} type="button">
					<RefreshCcw className="size-4" />
					{t("home.state.retry")}
				</Button>
			) : null}
		</section>
	);
}
