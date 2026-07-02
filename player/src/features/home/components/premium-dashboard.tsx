import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	BadgeDollarSign,
	Clock3,
	Dices,
	Gift,
	Shuffle,
	ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Bet, Draw, PlayerProfile, ThaiStockLive } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime, getResultTime } from "../utils/home-formatters";

const numberShortcuts = ["00", "11", "22", "33", "44", "55", "66", "77", "88", "99"];
const threeDNumberShortcuts = ["000", "111", "222", "333", "444", "555", "666", "777", "888", "999"];
const amountShortcuts = [100, 500, 1000, 5000, 10000];
const isResultNumber = (value: string) => /^\d{2,3}$/.test(value);

const sectionMotion = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0 },
};

const formatClock = (closeAt?: string) => {
	if (!closeAt) {
		return { major: "--", minor: "--" };
	}

	const remainingMs = Math.max(0, Date.parse(closeAt) - Date.now());
	const totalSeconds = Math.floor(remainingMs / 1000);
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;

	if (hours > 0) {
		return {
			major: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
			minor: `${String(seconds).padStart(2, "0")} sec`,
		};
	}

	return {
		major: `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
		minor: "min sec",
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

function formatCompactAmount(value: number) {
	if (value >= 1000) {
		return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value / 1000)}K`;
	}

	return formatAmount(value);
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
				<Link className="text-xs font-semibold text-emerald-300 hover:text-emerald-200" to={to}>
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
	selectedAmount,
	selectedNumber,
	setSelectedAmount,
	setSelectedNumber,
	thaiStockLive,
}: {
	currentNumber: string;
	nextDraw?: Draw;
	selectedAmount: number;
	selectedNumber: string;
	setSelectedAmount: (value: number) => void;
	setSelectedNumber: (value: string) => void;
	thaiStockLive?: ThaiStockLive;
}) {
	const countdown = useCountdown(nextDraw?.closeAt);
	const hasLiveNumber = isResultNumber(currentNumber);
	const gameLabel = nextDraw?.gameType === "three_d" ? "3D" : "2D";
	const rangeLabel = nextDraw?.gameType === "three_d" ? "000-999" : "00-99";
	const shortcutNumbers = nextDraw?.gameType === "three_d" ? threeDNumberShortcuts : numberShortcuts;
	const closeTime = nextDraw ? formatDateTime(nextDraw.closeAt) : "--";
	const thaiLive = thaiStockLive?.live;
	const liveTwod = thaiLive?.twod && isResultNumber(thaiLive.twod) ? thaiLive.twod : "--";
	const pickRandomNumber = () => {
		const upperLimit = nextDraw?.gameType === "three_d" ? 1000 : 100;
		const width = nextDraw?.gameType === "three_d" ? 3 : 2;
		const randomNumber = Math.floor(Math.random() * upperLimit)
			.toString()
			.padStart(width, "0");

		setSelectedNumber(randomNumber);
	};

	return (
		<motion.section
			className="home-workstation"
			initial={{ opacity: 0, scale: 0.992, y: 10 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			transition={{ duration: 0.36, ease: "easeOut" }}
		>
			<div className="home-workstation-header">
				<div className="min-w-0">
					<div className="designer-kicker">Current market</div>
					<h1>{nextDraw?.name ?? "No open market available"}</h1>
					<p>
						{nextDraw
							? `Round #${nextDraw.id.slice(0, 8)} · ${gameLabel} · ${rangeLabel}`
							: "Waiting for the next market window"}
					</p>
				</div>
				<div className="home-market-state">
					<span className="live-badge">
						<span className="live-dot" />
						{nextDraw ? "Open" : "Closed"}
					</span>
					<div className="home-countdown-pill">
						<Clock3 className="size-4" />
						<span className="numeric">{countdown.major}</span>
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
							className="home-live-number numeric"
							initial={{ opacity: 0, rotateX: -24, y: 12 }}
							key={currentNumber}
							transition={{ duration: 0.36, ease: "easeOut" }}
						>
							{currentNumber}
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
							<div>
								<span>Thai SET live</span>
								<strong className="numeric">{liveTwod}</strong>
							</div>
							<span className="live-badge">
								<span className="live-dot" />
								Live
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
								<span>Updated</span>
								<strong>{thaiLive?.time || "--"}</strong>
							</div>
						</div>
					</div>
				</div>

				<div className="home-slip-panel">
					<div className="home-slip-header">
						<div>
							<div className="designer-kicker">Quick bet</div>
							<h2>Build ticket</h2>
						</div>
						<button className="random-pick-button" onClick={pickRandomNumber} type="button">
							<Shuffle className="size-3.5" />
							Random
						</button>
					</div>

					<div>
						<div className="home-field-label">Number</div>
						<div className="designer-number-strip">
							{shortcutNumbers.map((number) => (
								<motion.button
									className={[
										"designer-number-chip numeric",
										selectedNumber === number ? "designer-number-chip-active" : "",
									].join(" ")}
									key={number}
									onClick={() => setSelectedNumber(number)}
									type="button"
									whileHover={{ y: -1 }}
									whileTap={{ scale: 0.97 }}
								>
									{number}
								</motion.button>
							))}
						</div>
					</div>

					<div>
						<div className="home-field-label">Stake</div>
						<div className="designer-amount-row">
							{amountShortcuts.map((amount) => (
								<motion.button
									className={[
										"designer-amount-chip numeric",
										selectedAmount === amount ? "designer-amount-chip-active" : "",
									].join(" ")}
									key={amount}
									onClick={() => setSelectedAmount(amount)}
									type="button"
									whileHover={{ y: -1 }}
									whileTap={{ scale: 0.97 }}
								>
									{formatCompactAmount(amount)}
								</motion.button>
							))}
						</div>
					</div>

					<div className="home-ticket-summary">
						<div>
							<span>Selected</span>
							<strong className="numeric">{selectedNumber}</strong>
						</div>
						<div>
							<span>Stake</span>
							<strong className="numeric">{formatAmount(selectedAmount)} MMK</strong>
						</div>
					</div>

					<Button asChild className="premium-cta h-12 w-full text-sm">
						<Link to="/bet">
							<span>Continue to bet slip</span>
							<ArrowRight className="size-4" />
						</Link>
					</Button>

					<div className="home-trust-note">
						<ShieldCheck className="size-4" />
						<span>Ticket is confirmed only after review on the bet page.</span>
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
		{ icon: Dices, label: "Today's tickets", value: formatAmount(recentBets.length + pendingBets.length) },
		{ icon: BadgeDollarSign, label: "Pending stake", value: formatAmount(totalStake) },
		{ icon: Gift, label: "Potential payout", value: formatAmount(projectedPayout) },
		{ icon: ShieldCheck, label: "Wins", value: formatAmount(wonBetCount) },
	];

	return (
		<motion.section
			className="stats-panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
			initial="hidden"
			animate="show"
			transition={{ delay: 0.14, duration: 0.32 }}
			variants={sectionMotion}
		>
			{stats.map((stat) => {
				const Icon = stat.icon;

				return (
					<div className="stat-item" key={stat.label}>
						<div className="stat-icon">
							<Icon className="size-5" />
						</div>
						<div>
							<div className="text-xs text-muted-foreground">{stat.label}</div>
							<div className="numeric mt-1 text-xl font-semibold text-foreground">
								{stat.value}
							</div>
						</div>
					</div>
				);
			})}
		</motion.section>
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
		<div className="space-y-2">
			{openDraws.slice(0, 3).map((draw) => (
				<Link className="side-row" key={draw.id} to="/bet">
					<div className="side-row-icon">{draw.gameType === "three_d" ? "3D" : "2D"}</div>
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
			))}
		</div>
	);
}

function TicketsList({ drawsById, pendingBets }: { drawsById: Map<string, Draw>; pendingBets: Bet[] }) {
	if (pendingBets.length === 0) {
		return <div className="empty-premium-row">No pending tickets.</div>;
	}

	return (
		<div className="space-y-3">
			{pendingBets.slice(0, 3).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<div className="ticket-premium-row" key={bet.id}>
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
					</div>
				);
			})}
		</div>
	);
}

function ResultsStrip({ recentResults }: { recentResults: Draw[] }) {
	if (recentResults.length === 0) {
		return <div className="empty-premium-row">No results yet.</div>;
	}

	return (
		<div className="grid grid-cols-4 gap-2">
			{recentResults.slice(0, 4).map((draw) => (
				<div className="result-tile" key={draw.id}>
					<div className="numeric text-lg font-bold">{draw.result ?? "--"}</div>
					<div className="mt-1 text-xs text-muted-foreground">
						{new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(
							new Date(draw.closeAt),
						)}
					</div>
				</div>
			))}
		</div>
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
	wonBetCount: number;
}) {
	const [selectedNumber, setSelectedNumber] = useState("00");
	const [selectedAmount, setSelectedAmount] = useState(1000);
	const currentNumber =
		nextDraw?.gameType === "three_d"
			? nextDraw.result ?? "3D"
			: thaiStockLive?.live.twod ?? nextDraw?.result ?? "--";

	return (
		<div className="designer-dashboard-shell grid gap-5 xl:grid-cols-[minmax(0,9fr)_minmax(330px,3fr)]">
			<div className="min-w-0 space-y-5">
				<CurrentRoundCard
					currentNumber={currentNumber}
					nextDraw={nextDraw}
					selectedAmount={selectedAmount}
					selectedNumber={selectedNumber}
					setSelectedAmount={setSelectedAmount}
					setSelectedNumber={setSelectedNumber}
					thaiStockLive={thaiStockLive}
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
					<Button className="premium-secondary-cta h-12 sm:min-w-40">
						Invite now
						<ArrowRight className="size-4" />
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
