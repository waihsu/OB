import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	BadgeDollarSign,
	Clock3,
	Dices,
	Gift,
	ShieldCheck,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Bet, Draw, PlayerProfile, ThaiStockLive } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime, getResultTime } from "../utils/home-formatters";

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

const sectionMotion = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0 },
};

const URGENT_THRESHOLD_MS = 5 * 60 * 1000;

const formatClock = (closeAt?: string) => {
	if (!closeAt) {
		return { major: "--", minor: "--", isUrgent: false, isClosed: true, srLabel: "No market open" };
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
			major: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
			minor: `${String(seconds).padStart(2, "0")} sec`,
			isUrgent,
			isClosed,
			srLabel: `Closes in ${hours} hour${hours === 1 ? "" : "s"} ${minutes} minutes`,
		};
	}

	return {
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

function SidebarSection({
	children,
	title,
	to,
}: {
	children: ReactNode;
	title: string;
	to: string;
}) {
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
					aria-label={`View all ${title.toLowerCase()}`}
					className="rounded text-xs font-semibold text-emerald-300 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
					to={to}
				>
					View all
				</Link>
			</div>
			{children}
		</motion.section>
	);
}

function CurrentRoundCard({
	currentNumber,
	nextDraw,
	thaiStockLive,
	thaiStockLiveRefreshing,
	thaiStockLiveUpdatedAt,
}: {
	currentNumber: string;
	nextDraw?: Draw;
	thaiStockLive?: ThaiStockLive;
	thaiStockLiveRefreshing?: boolean;
	thaiStockLiveUpdatedAt?: number;
}) {
	const countdown = useCountdown(nextDraw?.closeAt);
	const hasLiveNumber = isResultNumber(currentNumber);
	const gameLabel = nextDraw?.gameType === "three_d" ? "3D" : "2D";
	const rangeLabel = nextDraw?.gameType === "three_d" ? "000-999" : "00-99";
	const closeTime = nextDraw ? formatDateTime(nextDraw.closeAt) : "--";
	const thaiLive = thaiStockLive?.live;
	const liveTwod = thaiLive?.twod && isResultNumber(thaiLive.twod) ? thaiLive.twod : "--";
	const sourceUpdatedAt = formatLiveSourceTime(thaiLive?.time);
	const checkedAt = formatCheckedTime(thaiStockLiveUpdatedAt);
	const prefersReducedMotion = useReducedMotion();

	return (
		<motion.section
			className="home-workstation"
			initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.992, y: 10 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: "easeOut" }}
		>
			<div className="home-workstation-header">
				<div className="min-w-0">
					<div className="designer-kicker">Current market</div>
					<h1 className="home-title-gradient">{nextDraw?.name ?? "No open market available"}</h1>
					<p>
						{nextDraw
							? `Round #${nextDraw.id.slice(0, 8)} · ${gameLabel} · ${rangeLabel}`
							: "Waiting for the next market window"}
					</p>
				</div>
				<div className="home-market-state">
					<span className="live-badge" role="status">
						<span className="live-dot" aria-hidden="true" />
						{nextDraw ? "Open" : "Closed"}
					</span>
					<div
						className={`home-countdown-pill${countdown.isUrgent ? " is-urgent" : ""}`}
						role="timer"
					>
						<span className="home-countdown-icon-ring">
							<Clock3 className="size-4" aria-hidden="true" />
						</span>
						<span className="numeric" aria-hidden="true">
							{countdown.major}
						</span>
						<span className="sr-only">{countdown.srLabel}</span>
					</div>
				</div>
			</div>

			<div className="home-workstation-grid">
				<div className="market-brief-panel">
					<div className="market-brief-topline">
						<span>{hasLiveNumber ? "Live number" : "Market status"}</span>
						<strong>{gameLabel}</strong>
					</div>
					{hasLiveNumber ? (
						<motion.div
							animate={{ opacity: 1, rotateX: 0, y: 0 }}
							aria-live="polite"
							className="home-live-number-wrap"
							initial={prefersReducedMotion ? false : { opacity: 0, rotateX: -24, y: 12 }}
							key={currentNumber}
							transition={{ duration: prefersReducedMotion ? 0 : 0.36, ease: "easeOut" }}
						>
							<span className="home-live-number numeric">{currentNumber}</span>
						</motion.div>
					) : (
						<motion.div
							animate={{ opacity: 1, y: 0 }}
							className="home-market-open-copy"
							initial={{ opacity: 0, y: 10 }}
							key={nextDraw?.id ?? "closed"}
							transition={{ duration: 0.3, ease: "easeOut" }}
						>
							<strong>Open for betting</strong>
							<span>Accepting {rangeLabel} tickets until close.</span>
						</motion.div>
					)}

					<div className="home-market-facts">
						<div>
							<span>Close time</span>
							<strong>{closeTime}</strong>
						</div>
						<div>
							<span>Number range</span>
							<strong>{rangeLabel}</strong>
						</div>
						<div>
							<span>Status</span>
							<strong>{nextDraw ? "Taking bets" : "Unavailable"}</strong>
						</div>
					</div>

					<div className="home-live-result-panel">
						<div className="home-live-result-main">
							<div className="home-live-result-title">
								<span className="home-live-result-value numeric">{liveTwod}</span>
								<div>
									<span>Thai SET source</span>
									<strong>Realtime feed</strong>
								</div>
							</div>
							<span className="live-badge home-live-sync-badge">
								<span className="live-dot" />
								{thaiStockLiveRefreshing ? "Syncing" : "Live"}
							</span>
						</div>
						<div className="home-live-result-meta">
							<div>
								<span>SET</span>
								<strong className="numeric">{thaiLive?.set ?? "--"}</strong>
							</div>
							<div>
								<span>Value</span>
								<strong className="numeric">{thaiLive?.value ?? "--"}</strong>
							</div>
							<div>
								<span>Source time</span>
								<strong>{sourceUpdatedAt}</strong>
							</div>
						</div>
						<div className="home-live-result-sync">
							<Clock3 className="size-3.5" />
							<span>Checked {checkedAt} · auto refresh 30s</span>
						</div>
					</div>
				</div>

				<div className="home-slip-panel home-market-action-panel">
					<div className="home-slip-header">
						<div>
							<div className="designer-kicker">Bet desk</div>
							<h2>Open secure slip</h2>
						</div>
					</div>

					<div className="home-market-action-copy">
						<strong>Choose numbers on the bet page.</strong>
						<span>Home stays focused on market status. Ticket entry and final review happen in one dedicated flow.</span>
					</div>

					<div className="home-market-action-summary">
						<div>
							<span>Market</span>
							<strong>{gameLabel}</strong>
						</div>
						<div>
							<span>Range</span>
							<strong>{rangeLabel}</strong>
						</div>
						<div>
							<span>Time left</span>
							<strong className={countdown.isUrgent ? "text-red-300" : undefined}>
								{countdown.isClosed ? "Closed" : countdown.major}
							</strong>
						</div>
					</div>

					<Button asChild className="premium-cta h-12 w-full text-sm" disabled={!nextDraw}>
						<Link
							aria-label={
								nextDraw ? `Go to bet page for ${nextDraw.name}` : "No open market to bet on right now"
							}
							className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
							search={
								nextDraw
									? {
										drawId: nextDraw.id,
										gameType: nextDraw.gameType,
									}
									: {}
							}
							to="/bet"
						>
							<span>Go to bet page</span>
							<ArrowRight aria-hidden="true" className="size-4" />
						</Link>
					</Button>

					<div className="home-trust-note">
						<ShieldCheck aria-hidden="true" className="size-4" />
						<span>Number, stake, and confirmation stay inside the reviewed bet flow.</span>
					</div>
				</div>
			</div>
		</motion.section>
	);
}

function StatsGrid({
	pendingBets,
	recentBets,
	wonBetCount,
}: {
	pendingBets: Bet[];
	recentBets: Bet[];
	wonBetCount: number;
}) {
	const totalStake = pendingBets.reduce((sum, bet) => sum + bet.amount, 0);
	const projectedPayout = pendingBets.reduce((sum, bet) => sum + bet.payout, 0);
	const stats = [
		{ icon: Dices, label: "Today's tickets", stat: "tickets", value: formatAmount(recentBets.length + pendingBets.length) },
		{ icon: BadgeDollarSign, label: "Pending stake", stat: "stake", value: formatAmount(totalStake) },
		{ icon: Gift, label: "Potential payout", stat: "payout", value: formatAmount(projectedPayout) },
		{ icon: ShieldCheck, label: "Wins", stat: "wins", value: formatAmount(wonBetCount) },
	];

	return (
		<motion.ul
			animate="show"
			aria-label="Account summary"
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

function OpenRoundsList({
	emptyLabel = "No open rounds right now.",
	openDraws,
}: {
	emptyLabel?: string;
	openDraws: Draw[];
}) {
	if (openDraws.length === 0) {
		return <div className="empty-premium-row">{emptyLabel}</div>;
	}

	return (
		<ul className="space-y-2">
			{openDraws.slice(0, 3).map((draw) => (
				<li key={draw.id}>
					<Link
						aria-label={`${draw.name}, closes ${new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date(draw.closeAt))}`}
						className="side-row focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
						to="/bet"
					>
						<div className="side-row-icon" data-game={draw.gameType} aria-hidden="true">
							{draw.gameType === "three_d" ? "3D" : "2D"}
						</div>
						<div className="min-w-0 flex-1">
							<div className="truncate text-sm font-semibold">{draw.name}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								Result {formatDateTime(getResultTime(draw))}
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
	if (pendingBets.length === 0) {
		return <div className="empty-premium-row">No pending tickets.</div>;
	}

	return (
		<ul className="space-y-3">
			{pendingBets.slice(0, 3).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<li className="ticket-premium-row" key={bet.id}>
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<div className="truncate text-sm font-semibold">
									{draw?.name ?? "Draw unavailable"}
								</div>
								<div className="mt-1 text-xs text-muted-foreground">
									Number <span className="numeric text-foreground">{bet.number}</span> · Stake{" "}
									<span className="numeric text-foreground">{formatAmount(bet.amount)}</span>
								</div>
							</div>
							<StatusBadge status={bet.status} />
						</div>
					</li>
				);
			})}
		</ul>
	);
}

function ResultsStrip({ recentResults }: { recentResults: Draw[] }) {
	if (recentResults.length === 0) {
		return <div className="empty-premium-row">No results yet.</div>;
	}

	return (
		<ul className="grid grid-cols-4 gap-2">
			{recentResults.slice(0, 4).map((draw) => (
				<li className="result-tile" key={draw.id}>
					<div className="numeric text-lg font-bold">{draw.result ?? "--"}</div>
					<div className="mt-1 text-xs text-muted-foreground">
						{new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(
							new Date(draw.closeAt),
						)}
					</div>
				</li>
			))}
		</ul>
	);
}

export function PremiumDashboard({
	drawsById,
	nextDraw,
	openDraws,
	pendingBets,
	player,
	recentBets,
	recentResults,
	thaiStockLive,
	thaiStockLiveRefreshing,
	thaiStockLiveUpdatedAt,
	wonBetCount,
}: {
	drawsById: Map<string, Draw>;
	nextDraw?: Draw;
	openDraws: Draw[];
	pendingBets: Bet[];
	player?: PlayerProfile;
	recentBets: Bet[];
	recentResults: Draw[];
	thaiStockLive?: ThaiStockLive;
	thaiStockLiveRefreshing?: boolean;
	thaiStockLiveUpdatedAt?: number;
	wonBetCount: number;
}) {
	const currentNumber =
		nextDraw?.gameType === "three_d"
			? nextDraw.result ?? "3D"
			: nextDraw?.result ?? "--";

	return (
		<div className="designer-dashboard-shell grid gap-5 xl:grid-cols-[minmax(0,9fr)_minmax(330px,3fr)]">
			<div className="min-w-0 space-y-5">
				<CurrentRoundCard
					currentNumber={currentNumber}
					nextDraw={nextDraw}
					thaiStockLive={thaiStockLive}
					thaiStockLiveRefreshing={thaiStockLiveRefreshing}
					thaiStockLiveUpdatedAt={thaiStockLiveUpdatedAt}
				/>
				<StatsGrid
					pendingBets={pendingBets}
					recentBets={recentBets}
					wonBetCount={wonBetCount}
				/>
				<motion.section
					className="refer-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
					initial="hidden"
					animate="show"
					transition={{ delay: 0.18, duration: 0.32 }}
					variants={sectionMotion}
				>
					<div>
						<div className="text-xl font-semibold text-foreground">Refer & earn</div>
						<div className="mt-1 text-sm text-muted-foreground">
							Invite trusted players and grow your commission. Available balance{" "}
							<span className="numeric text-foreground">
								{formatAmount(player?.walletBalance)}
							</span>
						</div>
					</div>
					<Button className="premium-secondary-cta h-12 sm:min-w-40 focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background">
						Invite now
						<ArrowRight aria-hidden="true" className="size-4" />
					</Button>
				</motion.section>
			</div>

			<aside className="space-y-4">
				<SidebarSection title="Open rounds" to="/bet">
					<OpenRoundsList openDraws={openDraws.slice(0, 3)} />
				</SidebarSection>
				<SidebarSection title="Market queue" to="/draws">
					<OpenRoundsList
						emptyLabel="No queued rounds after the current market."
						openDraws={openDraws.slice(3, 6)}
					/>
				</SidebarSection>
				<SidebarSection title="My tickets" to="/bets">
					<TicketsList drawsById={drawsById} pendingBets={pendingBets} />
				</SidebarSection>
				<SidebarSection title="Recent results" to="/draws">
					<ResultsStrip recentResults={recentResults} />
				</SidebarSection>
			</aside>
		</div>
	);
}