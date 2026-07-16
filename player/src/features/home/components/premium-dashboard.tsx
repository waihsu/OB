import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	BadgeDollarSign,
	CalendarClock,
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
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { Bet, Draw, ThaiStockLive } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import {
	formatAmount,
	formatDateTime,
	getDrawTimingLabel,
	getResultTime,
	isBettableDraw,
} from "../utils/home-formatters";

const isResultNumber = (value: string) => /^\d{2,3}$/.test(value);

const formatCheckedTime = (value?: number) => {
	if (!value) {
		return "--";
	}

	return new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	}).format(value);
};

const formatLiveSourceTime = (value?: string) => {
	if (!value) {
		return "--";
	}

	const [, timePart] = value.split(" ");
	return timePart ?? value;
};

const formatShortTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
	}).format(new Date(value));

const formatMyanmarClockTime = (value: number) =>
	new Intl.DateTimeFormat("en", {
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
const MARKET_HOLOGRAPHIC_TOKENS = [
	"2D",
	"3D",
	"SET",
	"VALUE",
	"LIVE",
	"OPEN",
	"AM",
	"PM",
	"x80",
	"09",
	"12",
	"24",
	"39",
	"57",
	"72",
	"88",
	"99",
	"MAX",
];
const MARKET_HOLOGRAPHIC_CELLS = Array.from({ length: 36 }, (_, index) => ({
	delay: `${(index % 9) * 120}ms`,
	scale: (0.78 + (index % 5) * 0.08).toFixed(2),
	token: MARKET_HOLOGRAPHIC_TOKENS[index % MARKET_HOLOGRAPHIC_TOKENS.length],
	x: `${6 + ((index * 23) % 88)}%`,
	y: `${8 + ((index * 31) % 84)}%`,
}));

const formatClock = (closeAt?: string) => {
	if (!closeAt) {
		return { full: "--", major: "--", minor: "--", isUrgent: false, isClosed: true, srLabel: "No market open" };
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
			full: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
			major: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
			minor: `${String(seconds).padStart(2, "0")} sec`,
			isUrgent,
			isClosed,
			srLabel: `Closes in ${hours} hour${hours === 1 ? "" : "s"} ${minutes} minutes`,
		};
	}

	return {
		full: `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
		major: `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
		minor: "min sec",
		isUrgent,
		isClosed,
		srLabel: isClosed ? "Betting closed" : `Closes in ${minutes} minutes ${seconds} seconds`,
	};
};

function useCountdown(closeAt?: string) {
	const [now, setNow] = useState(Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1000);

		return () => window.clearInterval(timer);
	}, []);

	return useMemo(() => {
		void now;
		return formatClock(closeAt);
	}, [closeAt, now]);
}

function useLiveMyanmarTime() {
	const [now, setNow] = useState(Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1000);

		return () => window.clearInterval(timer);
	}, []);

	return useMemo(() => formatMyanmarClockTime(now), [now]);
}

const getRollingDigit = (digit: string, offset: number) => {
	if (!/^\d$/.test(digit)) {
		return "";
	}

	return String((Number(digit) + offset + 10) % 10);
};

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
		<span className="live-digit-card">
			{!prefersReducedMotion ? (
				<span
					aria-hidden="true"
					className={`live-digit-reel live-digit-reel-${index}`}
				>
					<span>{getRollingDigit(digit, -1)}</span>
					<span>{getRollingDigit(digit, 1)}</span>
				</span>
			) : null}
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
					className="live-digit-glyph"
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
						delay: prefersReducedMotion ? 0 : index * 0.18,
						duration: prefersReducedMotion ? 0 : 1.8,
						ease: [0.2, 0.86, 0.2, 1],
						repeat: prefersReducedMotion ? 0 : Infinity,
						repeatDelay: prefersReducedMotion ? 0 : 0.45,
					}}
				>
					{digit}
				</motion.span>
			</AnimatePresence>
		</span>
	);
}

function MarketHolographicWall({
	prefersReducedMotion,
}: {
	prefersReducedMotion: boolean | null;
}) {
	return (
		<div
			aria-hidden="true"
			className="market-holographic-wall"
			data-reduced-motion={prefersReducedMotion ? "true" : "false"}
		>
			<div className="market-holographic-orbit">
				<span className="market-radar-axis market-radar-axis-horizontal" />
				<span className="market-radar-axis market-radar-axis-vertical" />
				<span className="market-radar-sweep" />
				<span className="market-radar-blip" />
				<span className="market-radar-label">MARKET SIGNAL</span>
			</div>
			{MARKET_HOLOGRAPHIC_CELLS.map((cell, index) => (
				<span
					className="market-holographic-token"
					key={`${cell.token}-${index}`}
					style={{
						"--holo-delay": cell.delay,
						"--holo-scale": cell.scale,
						"--holo-token-x": cell.x,
						"--holo-token-y": cell.y,
					} as CSSProperties}
				>
					{cell.token}
				</span>
			))}
		</div>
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
		<div className="market-details-grid">
			<div className="market-stat-tile rounded-lg border border-white/10 bg-white/5 p-4">
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.set")}</span>
				<strong className="live-metric-value numeric mt-2 block text-2xl text-foreground">
					{thaiLive?.set ?? "--"}
				</strong>
			</div>
			<div className="market-stat-tile rounded-lg border border-white/10 bg-white/5 p-4">
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.value")}</span>
				<strong className="live-metric-value numeric mt-2 block text-2xl text-foreground">
					{thaiLive?.value ?? "--"}
				</strong>
			</div>
			<div className="market-stat-tile rounded-lg border border-white/10 bg-white/5 p-4">
				<span className="text-xs font-semibold uppercase text-muted-foreground">{t("home.live.sourceTime")}</span>
				<strong className="live-metric-value mt-2 block text-lg text-foreground">
					{sourceUpdatedAt}
				</strong>
			</div>
			<div className="market-stat-tile rounded-lg border border-white/10 bg-white/5 p-4">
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
}: {
	nextDraw?: Draw;
	openDraws: Draw[];
	thaiStockLive?: ThaiStockLive;
	thaiStockLiveRefreshing?: boolean;
	thaiStockLiveUpdatedAt?: number;
}) {
	const { t } = useTranslation();
	const [selectedMarketId, setSelectedMarketId] = useState(nextDraw?.id ?? "");

	useEffect(() => {
		if (openDraws.some((draw) => draw.id === selectedMarketId)) {
			return;
		}

		setSelectedMarketId(nextDraw?.id ?? "");
	}, [nextDraw?.id, openDraws, selectedMarketId]);

	const activeDraw = openDraws.find((draw) => draw.id === selectedMarketId) ?? nextDraw;
	const hasOpenMarket = Boolean(activeDraw);
	const countdown = useCountdown(activeDraw?.closeAt);
	const gameLabel = activeDraw?.gameType === "three_d" ? "3D" : "2D";
	const thaiLive = thaiStockLive?.live;
	const liveTwod = thaiLive?.twod && isResultNumber(thaiLive.twod) ? thaiLive.twod : "--";
	const liveDigits = liveTwod.padStart(2, "-").slice(-2).split("");
	const sourceUpdatedAt = formatLiveSourceTime(thaiLive?.time);
	const checkedAt = formatCheckedTime(thaiStockLiveUpdatedAt);
	const liveMyanmarTime = useLiveMyanmarTime();
	const prefersReducedMotion = useReducedMotion();
	const [wallPointer, setWallPointer] = useState({ active: false, x: 50, y: 38 });
	const betSearch = activeDraw
		? { drawId: activeDraw.id, gameType: activeDraw.gameType }
		: {};
	const wallPointerStyle = {
		"--holo-opacity": wallPointer.active ? "1" : "0.62",
		"--holo-x": `${wallPointer.x}%`,
		"--holo-y": `${wallPointer.y}%`,
	} as CSSProperties;
	const handleWallPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (prefersReducedMotion) {
			return;
		}

		const rect = event.currentTarget.getBoundingClientRect();
		setWallPointer({
			active: true,
			x: ((event.clientX - rect.left) / rect.width) * 100,
			y: ((event.clientY - rect.top) / rect.height) * 100,
		});
	};
	const handleWallPointerLeave = () => {
		setWallPointer((current) => ({ ...current, active: false }));
	};

	return (
		<motion.section
			className="home-workstation"
			initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.992, y: 10 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: "easeOut" }}
		>
			<div className="home-workstation-header">
				<div className="min-w-0">
					<div className="designer-kicker">{t("home.live.kicker")}</div>
					<h1 className="home-title-gradient">{t("home.live.title")}</h1>
					<p>
						{t("home.live.description")}
					</p>
				</div>
				<div className="home-market-state">
					{hasOpenMarket ? (
						<Link
							className="home-bet-cta home-bet-cta-desktop premium-cta inline-flex h-9 items-center justify-center gap-2 px-3 text-sm focus-visible-ring"
							search={betSearch}
							to="/bet"
						>
							<span>{t("home.actions.betNow")}</span>
							<ArrowRight className="size-4" />
						</Link>
					) : (
						<Link
							className="home-bet-cta home-bet-cta-desktop premium-cta inline-flex h-9 items-center justify-center gap-2 px-3 text-sm focus-visible-ring"
							to="/draws"
						>
							<span>{t("home.actions.viewResults")}</span>
							<ArrowRight className="size-4" />
						</Link>
					)}
					<span
						className={`live-badge${thaiStockLiveRefreshing ? "" : " is-live"}`}
						role="status"
					>
						<span className="live-dot" aria-hidden="true" />
						{thaiStockLiveRefreshing
							? t("home.live.syncing")
							: hasOpenMarket
								? t("home.live.live")
								: t("home.live.liveFeed")}
						<span className="live-signal-bars" aria-hidden="true">
							<span />
							<span />
							<span />
						</span>
					</span>
				</div>
			</div>

			<div className="home-workstation-grid">
				<div
					className="market-brief-panel"
					onPointerLeave={handleWallPointerLeave}
					onPointerMove={handleWallPointerMove}
					style={wallPointerStyle}
				>
					<MarketHolographicWall prefersReducedMotion={prefersReducedMotion} />
					<div className="live-scanline" aria-hidden="true" />
					<div className="grid gap-5 lg:grid-cols-[minmax(0,0.78fr)_minmax(320px,1fr)] lg:items-center">
						<div className="min-w-0">
							<div className="market-brief-topline">
								<span className="market-brief-label-desktop">
									{hasOpenMarket ? t("home.live.currentTwoDigit") : t("home.live.latestSetTwoDigit")}
								</span>
								<span className="market-brief-label-mobile">{t("home.live.latestSetTwoDigit")}</span>
								<strong className="market-brief-game-badge">2D</strong>
								<span className={`market-brief-live-state${thaiStockLiveRefreshing ? "" : " is-live"}`} role="status">
									<span aria-hidden="true" />
									{thaiStockLiveRefreshing
										? t("home.live.syncing")
										: hasOpenMarket
											? t("home.live.live")
											: t("home.live.liveFeed")}
								</span>
							</div>
							<motion.div
								animate={{ opacity: 1, rotateX: 0, y: 0 }}
								aria-label={liveTwod}
								aria-live="polite"
								className="home-live-number-wrap"
								initial={prefersReducedMotion ? false : { opacity: 0, rotateX: -24, y: 12 }}
								transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: "easeOut" }}
							>
								<div className="live-digit-rack numeric">
									{liveDigits.map((digit, index) => (
										<LiveDigit
											digit={digit}
											index={index}
											key={index}
											prefersReducedMotion={prefersReducedMotion}
										/>
									))}
								</div>
								<div className="live-action-stream" aria-hidden="true">
									<span />
									<span />
									<span />
									<span />
									<span />
								</div>
							</motion.div>
						</div>
						<div className="market-details-desktop">
							<MarketDetails
								liveMyanmarTime={liveMyanmarTime}
								sourceUpdatedAt={sourceUpdatedAt}
								thaiLive={thaiLive}
							/>
						</div>
					</div>

					<div className="home-mobile-market-action">
						<div className="home-mobile-countdown">
							<span>{hasOpenMarket ? t("home.live.bettingClosesFor") : t("home.live.bettingStatus")}</span>
							<strong className="home-mobile-market-name">
								{activeDraw ? `${gameLabel} · ${activeDraw.name}` : t("home.live.bettingClosed")}
							</strong>
							{activeDraw ? (
								<strong
									aria-label={countdown.srLabel}
									className={countdown.isUrgent ? "home-countdown-urgent-text numeric" : "numeric"}
								>
									{countdown.full}
								</strong>
							) : null}
						</div>
						{openDraws.length > 1 ? (
							<div className="home-mobile-market-picker">
								<span>{t("home.live.openMarkets")}</span>
								<div>
									{openDraws.slice(0, 3).map((draw) => {
										const drawGameLabel = draw.gameType === "three_d" ? "3D" : "2D";
										const isSelected = draw.id === activeDraw?.id;

										return (
											<button
												aria-pressed={isSelected}
												className={isSelected ? "is-selected" : undefined}
												key={draw.id}
												onClick={() => setSelectedMarketId(draw.id)}
												type="button"
											>
												<span>{drawGameLabel}</span>
												<strong>{draw.name}</strong>
											</button>
										);
									})}
								</div>
							</div>
						) : null}
						{hasOpenMarket ? (
							<Link
								className="home-mobile-bet-cta premium-cta focus-visible-ring"
								search={betSearch}
								to="/bet"
							>
								<span>{t("home.actions.betNow")}</span>
								<ArrowRight className="size-4" />
							</Link>
						) : (
							<Link className="home-mobile-bet-cta premium-cta focus-visible-ring" to="/draws">
								<span>{t("home.actions.viewResults")}</span>
								<ArrowRight className="size-4" />
							</Link>
						)}
					</div>

					<details className="market-details-mobile">
						<summary>
							<span>{t("home.live.marketDetails")}</span>
							<ChevronDown className="size-4" aria-hidden="true" />
						</summary>
						<div className="market-details-mobile-body">
							<MarketDetails
								liveMyanmarTime={liveMyanmarTime}
								sourceUpdatedAt={sourceUpdatedAt}
								thaiLive={thaiLive}
							/>
						</div>
					</details>

					<motion.div
						animate="show"
						className="home-market-facts"
						initial="hidden"
						transition={{ delay: 0.22, duration: 0.34 }}
						variants={sectionMotion}
					>
						<div>
							<span>{t("home.live.status")}</span>
							<strong>{thaiStockLiveRefreshing ? t("home.live.syncing") : t("home.live.liveFeed")}</strong>
						</div>
						<div>
							<span>{t("home.live.autoRefresh")}</span>
							<strong>{t("home.live.thirtySeconds")}</strong>
						</div>
						<div>
							<span>{t("home.live.openMarket")}</span>
							<strong className={countdown.isUrgent ? "home-countdown-urgent-text" : undefined}>
								{activeDraw ? `${gameLabel} · ${countdown.major}` : t("home.live.closed")}
							</strong>
						</div>
					</motion.div>

					<motion.div
						animate="show"
						className="home-live-result-sync"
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
							<div className="live-refresh-meter" aria-hidden="true">
								<span className={prefersReducedMotion ? "live-refresh-meter-fill reduced-motion" : "live-refresh-meter-fill"} />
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

function MarketTimeline({
	nextDraw,
	openDraws,
	recentResults,
}: {
	nextDraw?: Draw;
	openDraws: Draw[];
	recentResults: Draw[];
}) {
	const { t } = useTranslation();
	const timelineDraws = useMemo(() => {
		const seen = new Set<string>();
		const ordered = [nextDraw, ...openDraws, ...recentResults].filter(
			(draw): draw is Draw => Boolean(draw),
		);

		return ordered.filter((draw) => {
			if (seen.has(draw.id)) {
				return false;
			}

			seen.add(draw.id);
			return true;
		}).slice(0, 5);
	}, [nextDraw, openDraws, recentResults]);

	if (timelineDraws.length === 0) {
		return (
			<section className="market-timeline-panel">
				<div className="market-timeline-header">
					<div>
						<div className="premium-system-eyebrow">{t("home.timeline.kicker")}</div>
						<h2>{t("home.timeline.title")}</h2>
					</div>
					<CalendarClock className="size-5" aria-hidden="true" />
				</div>
				<div className="empty-premium-row">{t("home.empty.noMarketTimeline")}</div>
			</section>
		);
	}

	return (
		<motion.section
			animate="show"
			className="market-timeline-panel"
			initial="hidden"
			transition={{ delay: 0.1, duration: 0.32 }}
			variants={sectionMotion}
		>
			<div className="market-timeline-header">
				<div>
					<div className="premium-system-eyebrow">{t("home.timeline.kicker")}</div>
					<h2>{t("home.timeline.title")}</h2>
				</div>
				<Link className="market-timeline-link focus-visible-ring" to="/draws">
					{t("home.actions.viewAll")}
					<ArrowRight className="size-3.5" aria-hidden="true" />
				</Link>
			</div>
			<ul className="market-timeline-list">
				{timelineDraws.map((draw) => {
					const isOpen = isBettableDraw(draw);
					const tone = isOpen ? "open" : draw.status;
					const gameLabel = draw.gameType === "three_d" ? "3D" : "2D";
					const timingLabel = isOpen
						? getDrawTimingLabel(draw)
						: draw.result
							? t("home.timeline.resulted")
							: t("home.timeline.closed");

					return (
						<li className="market-timeline-item" data-status={tone} key={draw.id}>
							<div className="market-timeline-node" aria-hidden="true" />
							<div className="min-w-0">
								<div className="market-timeline-title-row">
									<span className="market-timeline-game">{gameLabel}</span>
									<strong>{draw.name}</strong>
								</div>
								<div className="market-timeline-meta">
									<span>{t("home.timeline.close")} {formatShortTime(draw.closeAt)}</span>
									<span>{t("home.timeline.result")} {formatShortTime(getResultTime(draw))}</span>
								</div>
							</div>
							<div className="market-timeline-state">
								<span>{isOpen ? t("home.status.open") : t(`home.status.${draw.status}`)}</span>
								<strong>{timingLabel}</strong>
							</div>
						</li>
					);
				})}
			</ul>
		</motion.section>
	);
}

function OpenRoundsList({
	emptyLabel,
	openDraws,
}: {
	emptyLabel?: string;
	openDraws: Draw[];
}) {
	const { t } = useTranslation();
	const emptyText = emptyLabel ?? t("home.empty.noOpenRounds");

	if (openDraws.length === 0) {
		return <div className="empty-premium-row">{emptyText}</div>;
	}

	return (
		<ul className="space-y-2">
			{openDraws.slice(0, 3).map((draw) => (
				<li key={draw.id}>
					<Link
						aria-label={t("home.aria.openRound", {
							name: draw.name,
							time: new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date(draw.closeAt)),
						})}
						className="side-row focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
						search={{ drawId: draw.id, gameType: draw.gameType }}
						to="/bet"
					>
						<div className="side-row-icon" data-game={draw.gameType} aria-hidden="true">
							{draw.gameType === "three_d" ? "3D" : "2D"}
						</div>
						<div className="min-w-0 flex-1">
							<div className="truncate text-sm font-semibold">{draw.name}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								{t("home.draw.resultTime", { time: formatDateTime(getResultTime(draw)) })}
							</div>
						</div>
						<div className="numeric text-sm font-semibold text-emerald-300">
							{new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(
								new Date(draw.closeAt),
							)}
						</div>
					</Link>
				</li>
			))}
		</ul>
	);
}

function TicketsList({ drawsById, pendingBets }: { drawsById: Map<string, Draw>; pendingBets: Bet[] }) {
	const { t } = useTranslation();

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
	const { t } = useTranslation();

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
						{formatShortTime(getResultTime(draw))}
					</div>
				</li>
			))}
		</ul>
	);
}

export function PremiumDashboard({
	drawsById,
	isError = false,
	isLoading = false,
	nextDraw,
	onRetry,
	openDraws,
	pendingBets,
	recentResults,
	summary,
	thaiStockLive,
	thaiStockLiveRefreshing,
	thaiStockLiveUpdatedAt,
	wonBetCount,
}: {
	drawsById: Map<string, Draw>;
	isError?: boolean;
	isLoading?: boolean;
	nextDraw?: Draw;
	onRetry?: () => void;
	openDraws: Draw[];
	pendingBets: Bet[];
	recentResults: Draw[];
	summary?: { pendingStake: number; potentialPayout: number; todayTicketCount: number; wonTicketCount: number };
	thaiStockLive?: ThaiStockLive;
	thaiStockLiveRefreshing?: boolean;
	thaiStockLiveUpdatedAt?: number;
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
		<div className="designer-dashboard-shell grid gap-5 xl:grid-cols-[minmax(0,9fr)_minmax(330px,3fr)]">
			<div className="min-w-0 space-y-5">
				<CurrentRoundCard
					nextDraw={nextDraw}
					openDraws={openDraws}
					thaiStockLive={thaiStockLive}
					thaiStockLiveRefreshing={thaiStockLiveRefreshing}
					thaiStockLiveUpdatedAt={thaiStockLiveUpdatedAt}
				/>
				<MarketTimeline
					nextDraw={nextDraw}
					openDraws={openDraws}
					recentResults={recentResults}
				/>
				<StatsGrid
					summary={summary}
					wonBetCount={wonBetCount}
				/>
			</div>

			<aside className="space-y-4">
				<SidebarSection title={t("home.sections.openRounds")} to="/bet">
					<OpenRoundsList openDraws={openDraws.slice(0, 3)} />
				</SidebarSection>
				{openDraws.length > 3 ? (
					<SidebarSection title={t("home.sections.marketQueue")} to="/draws">
						<OpenRoundsList openDraws={openDraws.slice(3, 6)} />
					</SidebarSection>
				) : null}
				<SidebarSection title={t("home.sections.myTickets")} to="/bets">
					<TicketsList drawsById={drawsById} pendingBets={pendingBets} />
				</SidebarSection>
				<SidebarSection title={t("home.sections.recentResults")} to="/draws">
					<ResultsStrip recentResults={recentResults} />
				</SidebarSection>
			</aside>
		</div>
	);
}

function HomeLoadingLine({ className = "" }: { className?: string }) {
	return <span aria-hidden="true" className={`home-dashboard-loading-line ${className}`} />;
}

function HomeDashboardSkeleton() {
	return (
		<div aria-busy="true" aria-label="Loading dashboard" className="home-dashboard-loading">
			<div className="home-dashboard-loading-main">
				<HomeLoadingLine className="home-dashboard-loading-kicker" />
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
				<div className="designer-kicker">{t("home.state.unavailable")}</div>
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
