import {
	ArrowRight,
	Clock3,
	Receipt,
	ShieldCheck,
	Sparkles,
	Trophy,
	Wallet,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type {
	Bet,
	Draw,
	DrawStatus,
	PlayerHomeDashboard,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { ThaiStockLivePanel } from "@/features/draws/thai-stock-live-panel";

const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getResultTime = (draw: Draw) =>
	draw.name.startsWith("Thai 2D ")
		? new Date(Date.parse(draw.closeAt) + 30 * 60_000).toISOString()
		: draw.closeAt;

const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

const getDrawTimingLabel = (draw: Draw, now = Date.now()) => {
	const closeAt = Date.parse(draw.closeAt);
	const minutes = Math.max(0, Math.ceil((closeAt - now) / 60_000));

	if (minutes <= 0) {
		return "Closed for betting";
	}

	if (minutes < 60) {
		return `${minutes} min left`;
	}

	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;

	return remainingMinutes > 0
		? `${hours}h ${remainingMinutes}m left`
		: `${hours}h left`;
};

const statusClass: Record<DrawStatus | Bet["status"], string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-100 text-slate-700 ring-slate-600/20",
	draft: "bg-slate-100 text-slate-700 ring-slate-600/20",
	lost: "bg-slate-100 text-slate-700 ring-slate-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
	resulted: "bg-cyan-50 text-cyan-700 ring-cyan-600/20",
	settled: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	won: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

function StatusBadge({ status }: { status: DrawStatus | Bet["status"] }) {
	return <span className={`status-pill capitalize ${statusClass[status]}`}>{status}</span>;
}

function SummaryTile({
	label,
	value,
}: {
	label: string;
	value: string;
}) {
	return (
		<div className="market-strip min-w-0 p-3">
			<div className="truncate text-xs text-white/60">{label}</div>
			<div className="type-title numeric mt-1 font-semibold">{value}</div>
		</div>
	);
}

function DrawMetric({
	icon: Icon,
	label,
	value,
}: {
	icon: typeof Wallet;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-lg border border-white/10 bg-slate-950/28 p-3">
			<div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
				<span>{label}</span>
				<Icon className="size-4" />
			</div>
			<div className="numeric mt-2 text-sm font-semibold text-foreground">{value}</div>
		</div>
	);
}

function DrawSpotlight({
	draw,
	latestDraw,
}: {
	draw?: Draw;
	latestDraw?: Draw;
}) {
	if (!draw) {
		return (
			<div className="premium-card p-5">
				<div className="flex items-start justify-between gap-4">
					<div>
						<div className="section-eyebrow">Market</div>
						<h2 className="mt-1 text-xl font-semibold">No live draw right now</h2>
						<p className="mt-2 max-w-xl text-sm text-muted-foreground">
							New rounds will appear here as soon as betting is open.
						</p>
					</div>
					<div className="rounded-lg border border-white/10 bg-white/7 p-2 text-muted-foreground">
						<Clock3 className="size-5" />
					</div>
				</div>

				{latestDraw ? (
					<div className="mt-5 rounded-lg border border-white/10 bg-white/6 p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<div className="text-sm font-semibold">{latestDraw.name}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									Last close {formatDateTime(latestDraw.closeAt)}
								</div>
							</div>
							<StatusBadge
								status={
									latestDraw.status === "open" && !isBettableDraw(latestDraw)
										? "closed"
										: latestDraw.status
								}
							/>
						</div>
					</div>
				) : null}
			</div>
		);
	}

	return (
		<div className="premium-card overflow-hidden">
			<div className="border-b border-white/10 bg-white/5 px-5 py-4">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div>
						<div className="section-eyebrow">Live draw</div>
						<h2 className="mt-1 text-2xl font-semibold">{draw.name}</h2>
						<p className="mt-2 text-sm text-muted-foreground">
							Bet closes {formatDateTime(draw.closeAt)}
						</p>
					</div>
					<div className="flex items-center gap-2">
						<div className="rounded-full border border-emerald-300/30 bg-emerald-300/12 px-3 py-1 text-xs font-semibold text-emerald-100">
							{getDrawTimingLabel(draw)}
						</div>
						<StatusBadge status={draw.status} />
					</div>
				</div>
			</div>

			<div className="p-5">
				<div className="grid gap-3 sm:grid-cols-3">
					<DrawMetric icon={Clock3} label="Bet closes" value={formatDateTime(draw.closeAt)} />
					<DrawMetric icon={ShieldCheck} label="Result time" value={formatDateTime(getResultTime(draw))} />
					<DrawMetric icon={Receipt} label="Result" value={draw.result ?? "Pending"} />
				</div>

				<div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="text-sm text-muted-foreground">
						Choose numbers and submit before the draw closes.
					</div>
					<Button asChild className="h-12 w-full sm:w-auto">
						<Link to="/bet">
							<Receipt className="size-4" />
							<span>Place bet</span>
							<ArrowRight className="size-4" />
						</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}

function PendingTicketList({
	drawsById,
	rows,
}: {
	drawsById: Map<string, Draw>;
	rows: Bet[];
}) {
	if (rows.length === 0) {
		return (
			<div className="premium-panel p-4 text-sm text-muted-foreground">
				No pending tickets right now.
			</div>
		);
	}

	return (
		<div className="grid gap-3">
			{rows.slice(0, 4).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<div
						className="rounded-lg border border-white/10 bg-white/6 p-4 transition-colors hover:border-emerald-300/40 hover:bg-white/8"
						key={bet.id}
					>
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<div className="truncate text-sm font-semibold">
									{draw?.name ?? "Draw unavailable"}
								</div>
								<div className="mt-1 text-xs text-muted-foreground">
									{draw ? formatDateTime(draw.closeAt) : "Waiting for draw"}
								</div>
							</div>
							<StatusBadge status={bet.status} />
						</div>

						<div className="mt-3 grid grid-cols-2 gap-2">
							<div className="rounded-lg bg-slate-950/30 px-3 py-2">
								<div className="text-xs text-muted-foreground">Number</div>
								<div className="numeric mt-1 font-semibold">{bet.number}</div>
							</div>
							<div className="rounded-lg bg-slate-950/30 px-3 py-2">
								<div className="text-xs text-muted-foreground">Stake</div>
								<div className="numeric mt-1 font-semibold">{formatAmount(bet.amount)}</div>
							</div>
						</div>
					</div>
				);
			})}
		</div>
	);
}

function RecentResults({ rows }: { rows: Draw[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No results yet.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.map((draw) => (
				<div
					className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3"
					key={draw.id}
				>
					<div className="min-w-0">
						<div className="truncate text-sm font-semibold">{draw.name}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{formatDateTime(draw.closeAt)}
						</div>
					</div>
					<div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-emerald-300/12 text-lg font-semibold text-emerald-100 ring-1 ring-emerald-300/25">
						<span className="numeric">{draw.result ?? "--"}</span>
					</div>
				</div>
			))}
		</div>
	);
}

export function HomePage() {
	const dashboardQuery = useQuery<PlayerHomeDashboard>({
		queryFn: operationsApi.getHomeDashboard,
		queryKey: queryKeys.dashboard(),
	});
	const player = dashboardQuery.data?.player;
	const draws = dashboardQuery.data?.draws ?? [];
	const pendingBets = dashboardQuery.data?.pendingBets ?? [];
	const allBets = dashboardQuery.data?.recentBets ?? [];
	const now = Date.now();
	const openDraws = draws
		.filter((draw) => isBettableDraw(draw, now))
		.sort((left, right) => Date.parse(left.closeAt) - Date.parse(right.closeAt));
	const nextDraw = openDraws[0];
	const latestVisibleDraw = draws[0];
	const drawsById = new Map(draws.map((draw) => [draw.id, draw]));
	const recentResults = draws
		.filter((draw) => ["resulted", "settled"].includes(draw.status))
		.slice(0, 4);
	const wonBets = allBets.filter((bet) => bet.status === "won").length;

	return (
		<div className="space-y-5">
			<section className="premium-hero p-5 sm:p-6">
				<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.52fr)] lg:items-end">
					<div className="min-w-0">
						<div className="flex items-center gap-2 text-sm font-medium text-white/70">
							<Wallet className="size-4 text-emerald-200" />
							<span>Available balance</span>
						</div>
						<div className="type-display numeric mt-2 font-semibold">
							{formatAmount(player?.walletBalance)}
						</div>
						<div className="mt-4 flex flex-col gap-3 sm:flex-row">
							<Button asChild className="h-12 w-full sm:w-auto">
								<Link to="/bet">
									<Receipt className="size-4" />
									<span>Place bet</span>
									<ArrowRight className="size-4" />
								</Link>
							</Button>
							<Button asChild className="h-12 w-full border-white/15 bg-white/8 text-white hover:bg-white/12 sm:w-auto" variant="outline">
								<Link to="/wallet">
									<WalletCards className="size-4" />
									<span>Wallet</span>
								</Link>
							</Button>
						</div>
					</div>

					<div className="grid grid-cols-3 gap-2">
						<SummaryTile label="Live" value={String(openDraws.length)} />
						<SummaryTile label="Pending" value={String(pendingBets.length)} />
						<SummaryTile label="Won" value={String(wonBets)} />
					</div>
				</div>
			</section>

			<ThaiStockLivePanel initialData={dashboardQuery.data?.thaiStockLive} />

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1.22fr)_minmax(320px,0.78fr)]">
				<div className="space-y-4">
					<DrawSpotlight draw={nextDraw} latestDraw={latestVisibleDraw} />

					<div className="grid gap-3 sm:grid-cols-2">
						<Button asChild className="h-12 justify-between" variant="outline">
							<Link to="/draws">
								<span className="inline-flex items-center gap-2">
									<Trophy className="size-4" />
									Results
								</span>
								<ArrowRight className="size-4" />
							</Link>
						</Button>
						<Button asChild className="h-12 justify-between" variant="outline">
							<Link to="/bets">
								<span className="inline-flex items-center gap-2">
									<Sparkles className="size-4" />
									My tickets
								</span>
								<ArrowRight className="size-4" />
							</Link>
						</Button>
					</div>
				</div>

				<div className="space-y-4">
					<section className="premium-card p-5">
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="section-eyebrow">Tickets</div>
								<h3 className="mt-1 text-base font-semibold">Pending tickets</h3>
							</div>
							<Link
								className="text-xs font-semibold text-emerald-200 hover:text-emerald-100"
								to="/bets"
							>
								View all
							</Link>
						</div>
						<div className="mt-4">
							<PendingTicketList drawsById={drawsById} rows={pendingBets} />
						</div>
					</section>

					<section className="premium-card p-5">
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="section-eyebrow">Results</div>
								<h3 className="mt-1 text-base font-semibold">Recent results</h3>
							</div>
							<Link
								className="text-xs font-semibold text-emerald-200 hover:text-emerald-100"
								to="/draws"
							>
								View all
							</Link>
						</div>
						<div className="mt-4">
							<RecentResults rows={recentResults} />
						</div>
					</section>
				</div>
			</section>
		</div>
	);
}