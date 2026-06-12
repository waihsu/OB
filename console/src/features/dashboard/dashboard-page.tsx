import {
	AlertTriangle,
	ArrowDownRight,
	ArrowUpRight,
	Banknote,
	CheckCircle2,
	Clock3,
	type LucideIcon,
	ReceiptText,
	Ticket,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useQueries } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type {
	AuditLog,
	Bet,
	Draw,
	DrawStatus,
	LedgerEntry,
	WalletRequest,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const formatTime = (value: string | null) =>
	value
		? new Intl.DateTimeFormat("en", {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(new Date(value))
		: "-";

const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

const displayDrawStatus = (draw: Draw): DrawStatus =>
	draw.status === "open" && !isBettableDraw(draw) ? "closed" : draw.status;

const statusClass = (status: string) => {
	switch (status) {
		case "open":
		case "won":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "pending":
		case "draft":
			return "bg-amber-50 text-amber-700 ring-amber-600/20";
		case "resulted":
			return "bg-blue-50 text-blue-700 ring-blue-600/20";
		case "settled":
			return "bg-violet-50 text-violet-700 ring-violet-600/20";
		case "cancelled":
		case "lost":
			return "bg-rose-50 text-rose-700 ring-rose-600/20";
		default:
			return "bg-slate-50 text-slate-700 ring-slate-600/20";
	}
};

function StatusBadge({ status }: { status: string }) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusClass(status)}`}
		>
			{status}
		</span>
	);
}

function Panel({
	children,
	subtitle,
	title,
}: {
	children: ReactNode;
	subtitle?: string;
	title: string;
}) {
	return (
		<section className="ops-card">
			<div className="border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{title}</h2>
				{subtitle ? (
					<div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
				) : null}
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}

function MetricCard({
	detail,
	href,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	href?: string;
	icon: LucideIcon;
	label: string;
	tone?: "danger" | "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		danger: "border-rose-300/25 bg-rose-300/8 text-rose-100",
		neutral: "border-white/10 bg-white/5 text-sky-100",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/25 bg-rose-300/12 text-rose-200",
		neutral: "border-white/10 bg-white/7 text-sky-200",
		success: "border-emerald-300/25 bg-emerald-300/12 text-emerald-200",
		warning: "border-amber-300/25 bg-amber-300/14 text-amber-200",
	}[tone];
	const content = (
		<div
			className={`group rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors hover:bg-white/8 ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="truncate text-xs text-muted-foreground">{label}</div>
					<div className="ops-value font-semibold">{value}</div>
					{detail ? (
						<div className="truncate text-[10px] text-muted-foreground">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
			</div>
		</div>
	);

	if (!href) {
		return content;
	}

	return (
		<Link
			className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			to={href}
		>
			{content}
		</Link>
	);
}

function SummaryStrip({
	alertCount,
	exposure,
	openDraws,
	pendingBets,
}: {
	alertCount: number;
	exposure: number;
	openDraws: number;
	pendingBets: number;
}) {
	const calm = alertCount === 0;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Live operations</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{calm ? "Queues clear" : `${alertCount} queues need review`}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Monitor draw state, live exposure, wallet reconciliation, and settlement from one desk.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Open</div>
							<div className="ops-value mt-1">{openDraws}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Bets</div>
							<div className="ops-value mt-1">{pendingBets}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Exposure</div>
							<div className="ops-value mt-1">{formatAmount(exposure)}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					calm
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-amber-300/25 bg-amber-300/10"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{calm ? (
							<CheckCircle2 className="size-5 text-emerald-200" />
						) : (
							<AlertTriangle className="size-5 text-amber-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{calm ? "No critical operator queue" : "Operator attention required"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{calm
								? "Keep watching live bets and upcoming draw close times."
								: "Prioritize highlighted wallet and draw workflow items first."}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function ErrorState({ message }: { message: string }) {
	return (
		<div className="flex items-center gap-2 rounded-md border border-amber-300/30 bg-amber-300/12 px-3 py-2 text-sm text-amber-100">
			<AlertTriangle className="size-4" />
			<span>{message}</span>
		</div>
	);
}

function AlertItem({
	action,
	count,
	description,
	severity = "normal",
	title,
}: {
	action: ReactNode;
	count: number;
	description: string;
	severity?: "normal" | "warning";
	title: string;
}) {
	return (
		<div
			className={`rounded-sm border px-3 py-3 ${
				severity === "warning"
					? "border-amber-300/30 bg-amber-300/12"
					: "border-white/10 bg-white/5"
			}`}
		>
			<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex min-w-0 items-start gap-3">
					<div
						className={`flex size-8 shrink-0 items-center justify-center rounded-sm border text-sm font-semibold ${
							severity === "warning"
								? "border-amber-300/30 bg-amber-300/16 text-amber-100"
								: "border-white/10 bg-white/7 text-muted-foreground"
						}`}
					>
						{count}
					</div>
					<div className="min-w-0">
						<div className="text-sm font-medium">{title}</div>
						<div className="mt-0.5 text-xs text-muted-foreground">
							{description}
						</div>
					</div>
				</div>
				{action}
			</div>
		</div>
	);
}

function OperationalAlerts({
	bets,
	draws,
	walletRequests,
}: {
	bets: Bet[];
	draws: Draw[];
	walletRequests: WalletRequest[];
}) {
	const pendingWithdrawals = walletRequests.filter(
		(request) => request.status === "pending" && request.type === "withdrawal",
	);
	const pendingDeposits = walletRequests.filter(
		(request) => request.status === "pending" && request.type === "deposit",
	);
	const closedDraws = draws.filter((draw) => displayDrawStatus(draw) === "closed");
	const resultedDraws = draws.filter((draw) => draw.status === "resulted");
	const highValuePendingBets = bets.filter(
		(bet) => bet.status === "pending" && bet.amount >= 100_000,
	);
	const alerts = [
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link
						search={{ requestStatus: "pending", requestType: "withdrawal" }}
						to="/wallets"
					>
						Review
					</Link>
				</Button>
			),
			count: pendingWithdrawals.length,
			description: "Withdrawal requests are waiting for reconciliation.",
			title: "Pending withdrawals",
			warning: pendingWithdrawals.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link
						search={{ requestStatus: "pending", requestType: "deposit" }}
						to="/wallets"
					>
						Review
					</Link>
				</Button>
			),
			count: pendingDeposits.length,
			description: "Deposit requests are waiting for payment matching.",
			title: "Pending deposits",
			warning: pendingDeposits.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link search={{ status: "closed" }} to="/draws">
						Open draws
					</Link>
				</Button>
			),
			count: closedDraws.length,
			description: "Closed draws need result entry.",
			title: "Draws waiting result",
			warning: closedDraws.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link search={{ status: "resulted" }} to="/draws">
						Settle
					</Link>
				</Button>
			),
			count: resultedDraws.length,
			description: "Resulted draws are waiting for settlement.",
			title: "Draws waiting settlement",
			warning: resultedDraws.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link search={{ status: "pending" }} to="/bets">
						Inspect
					</Link>
				</Button>
			),
			count: highValuePendingBets.length,
			description: "Pending bets at or above 100,000 are listed for operator review.",
			title: "High-value pending bets",
			warning: highValuePendingBets.length > 0,
		},
	];

	return (
		<Panel
			subtitle="Prioritized queues for operator review."
			title="Operational alerts"
		>
			<div className="space-y-2">
				{alerts.map((alert) => (
					<AlertItem
						action={alert.action}
						count={alert.count}
						description={alert.description}
						key={alert.title}
						severity={alert.warning ? "warning" : "normal"}
						title={alert.title}
					/>
				))}
			</div>
		</Panel>
	);
}

function DrawRows({ rows }: { rows: Draw[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No draws yet.</div>;
	}

	return (
		<div className="overflow-x-auto">
			<table className="table-sticky w-full text-left text-sm">
				<thead className="text-xs uppercase text-muted-foreground">
					<tr>
						<th className="py-2 pr-4 font-medium sticky-col">Draw</th>
						<th className="py-2 pr-4 font-medium">Status</th>
						<th className="py-2 pr-4 font-medium">Close</th>
						<th className="py-2 font-medium">Result</th>
					</tr>
				</thead>
				<tbody>
					{rows.slice(0, 6).map((draw) => (
						<tr className="border-t" key={draw.id}>
							<td className="min-w-[150px] py-2 pr-4 font-medium sticky-col">
								{draw.name}
							</td>
							<td className="py-2 pr-4">
								<StatusBadge status={displayDrawStatus(draw)} />
							</td>
							<td className="min-w-[150px] py-2 pr-4 text-muted-foreground">
								{formatTime(draw.closeAt)}
							</td>
							<td className="py-2 font-semibold">{draw.result ?? "-"}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

function BetRows({ rows }: { rows: Bet[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No bets yet.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.slice(0, 6).map((bet) => (
				<div
					className="rounded-sm border border-white/8 bg-white/[0.035] px-3 py-2"
					key={bet.id}
				>
					<div className="flex items-center justify-between gap-4">
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<div className="font-semibold">#{bet.number}</div>
								<StatusBadge status={bet.status} />
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								{bet.userId}
							</div>
						</div>
						<div className="ops-value text-right">{formatAmount(bet.amount)}</div>
					</div>
				</div>
			))}
		</div>
	);
}

function LedgerRows({ rows }: { rows: LedgerEntry[] }) {
	if (rows.length === 0) {
		return (
			<div className="text-sm text-muted-foreground">
				No ledger entries yet.
			</div>
		);
	}

	return (
		<div className="space-y-2">
			{rows.slice(0, 6).map((entry) => {
				const positive = entry.amount >= 0;
				const Icon = positive ? ArrowUpRight : ArrowDownRight;

				return (
					<div
						className="flex items-center justify-between gap-4 rounded-sm border border-white/8 bg-white/[0.035] px-3 py-2"
						key={entry.id}
					>
						<div className="flex min-w-0 items-center gap-3">
							<div
								className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${
									positive
										? "border-emerald-300/25 bg-emerald-300/10 text-emerald-200"
										: "border-rose-300/25 bg-rose-300/10 text-rose-200"
								}`}
							>
								<Icon className="size-4" />
							</div>
							<div className="min-w-0">
								<div className="truncate font-medium">{entry.type}</div>
								<div className="text-xs text-muted-foreground">
									{formatTime(entry.createdAt)}
								</div>
							</div>
						</div>
						<div
							className={`ops-value text-right ${
								positive ? "text-emerald-100" : "text-rose-100"
							}`}
						>
							{positive ? "+" : ""}
							{formatAmount(entry.amount)}
						</div>
					</div>
				);
			})}
		</div>
	);
}

function AuditRows({ rows }: { rows: AuditLog[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No audit logs yet.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.slice(0, 6).map((log) => (
				<div
					className="rounded-sm border border-white/8 bg-white/[0.035] px-3 py-2"
					key={log.id}
				>
					<div className="flex items-start justify-between gap-3">
						<div className="min-w-0">
							<div className="truncate font-medium">{log.action}</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								{log.entityType} / {log.entityId}
							</div>
						</div>
						<div className="shrink-0 text-right text-xs text-muted-foreground">
							{formatTime(log.createdAt)}
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

export function DashboardPage() {
	const [
		drawsQuery,
		betsQuery,
		ledgerQuery,
		auditQuery,
		walletRequestsQuery,
	] = useQueries({
		queries: [
			{
				queryFn: () => operationsApi.listDraws({ limit: 100 }),
				queryKey: queryKeys.draws({ limit: 100 }),
			},
			{
				queryFn: () => operationsApi.listBets({ limit: 100 }),
				queryKey: queryKeys.bets({ limit: 100 }),
			},
			{
				queryFn: () => operationsApi.listLedger({ limit: 6 }),
				queryKey: queryKeys.ledger({ limit: 6 }),
			},
			{
				queryFn: () => operationsApi.listAudit({ limit: 6 }),
				queryKey: queryKeys.audit({ limit: 6 }),
			},
			{
				queryFn: () =>
					operationsApi.listWalletRequests({ limit: 100, status: "pending" }),
				queryKey: queryKeys.walletRequests({ limit: 100, status: "pending" }),
			},
		],
	});

	const draws = drawsQuery.data ?? [];
	const bets = betsQuery.data ?? [];
	const ledger = ledgerQuery.data ?? [];
	const audit = auditQuery.data ?? [];
	const walletRequests = walletRequestsQuery.data ?? [];
	const pendingBets = bets.filter((bet) => bet.status === "pending");
	const openDraws = draws.filter((draw) => displayDrawStatus(draw) === "open");
	const awaitingSettlement = draws.filter((draw) => draw.status === "resulted");
	const waitingResult = draws.filter((draw) => displayDrawStatus(draw) === "closed");
	const pendingExposure = pendingBets.reduce(
		(total, bet) => total + bet.amount,
		0,
	);
	const ledgerTotal = ledger.reduce((total, entry) => total + entry.amount, 0);
	const highValuePendingBets = pendingBets.filter((bet) => bet.amount >= 100_000);
	const hasActionRequired =
		walletRequests.length > 0 ||
		pendingBets.length > 0 ||
		waitingResult.length > 0 ||
		awaitingSettlement.length > 0;
	const alertCount =
		walletRequests.length +
		waitingResult.length +
		awaitingSettlement.length +
		highValuePendingBets.length;

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Operations command</div>
						<h2 className="ops-title mt-1 font-semibold">
							Executive dashboard
						</h2>
					</div>
					<div className="inline-flex w-fit items-center rounded-sm border border-white/10 bg-white/7 px-2.5 py-1 text-xs text-muted-foreground">
						{hasActionRequired ? "Action required" : "All queues clear"}
					</div>
				</div>
				<SummaryStrip
					alertCount={alertCount}
					exposure={pendingExposure}
					openDraws={openDraws.length}
					pendingBets={pendingBets.length}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-4">
					<MetricCard
						detail="Bettable now"
						href="/draws"
						icon={Clock3}
						label="Open draws"
						tone={openDraws.length > 0 ? "success" : "neutral"}
						value={String(openDraws.length)}
					/>
					<MetricCard
						detail="Awaiting result"
						href="/bets"
						icon={Ticket}
						label="Pending bets"
						tone={pendingBets.length > 0 ? "warning" : "neutral"}
						value={String(pendingBets.length)}
					/>
					<MetricCard
						detail="Resulted draws"
						href="/draws"
						icon={Clock3}
						label="Awaiting settlement"
						tone={awaitingSettlement.length > 0 ? "warning" : "neutral"}
						value={String(awaitingSettlement.length)}
					/>
					<MetricCard
						detail="Open stake value"
						href="/bets"
						icon={Banknote}
						label="Exposure"
						tone={pendingExposure > 0 ? "warning" : "neutral"}
						value={formatAmount(pendingExposure)}
					/>
					<MetricCard
						detail="Deposits/withdrawals"
						href="/wallets"
						icon={WalletCards}
						label="Pending wallets"
						tone={walletRequests.length > 0 ? "warning" : "neutral"}
						value={String(walletRequests.length)}
					/>
					<MetricCard
						detail="Latest ledger page"
						href="/ledger"
						icon={WalletCards}
						label="Ledger delta"
						tone={ledgerTotal >= 0 ? "success" : "danger"}
						value={formatAmount(ledgerTotal)}
					/>
					<MetricCard
						detail="Recent audit logs"
						href="/audit"
						icon={ReceiptText}
						label="Audit events"
						value={String(audit.length)}
					/>
					<MetricCard
						detail="At or above 100,000"
						href="/risk"
						icon={AlertTriangle}
						label="High value"
						tone={highValuePendingBets.length > 0 ? "danger" : "neutral"}
						value={String(highValuePendingBets.length)}
					/>
				</div>
			</section>

			{[
				drawsQuery,
				betsQuery,
				ledgerQuery,
				auditQuery,
				walletRequestsQuery,
			].some((query) => query.isError) ? (
				<ErrorState message="Admin data could not be loaded. Sign in with an active admin profile and check the server." />
			) : null}

			<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
				<div className="grid gap-4 xl:grid-cols-2">
					<Panel title="Operations overview">
						<DrawRows rows={draws} />
					</Panel>

					<Panel
						subtitle="Latest bet stream by number and exposure."
						title="Realtime activity"
					>
						<BetRows rows={bets} />
					</Panel>
				</div>

				<OperationalAlerts
					bets={bets}
					draws={draws}
					walletRequests={walletRequests}
				/>
			</div>

			<div className="grid gap-4 xl:grid-cols-2">
				<Panel
					subtitle="Most recent wallet and bet ledger movements."
					title="Financial summary"
				>
					<LedgerRows rows={ledger} />
				</Panel>

				<Panel subtitle="Latest operator and system actions." title="Audit trail">
					<AuditRows rows={audit} />
				</Panel>
			</div>
		</div>
	);
}
