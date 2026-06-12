import {
	ArrowDownRight,
	ArrowUpRight,
	CalendarDays,
	Download,
	type LucideIcon,
	RefreshCcw,
	Ticket,
	Users,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type { DailyReport } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { downloadCsv } from "@/shared/export/csv";
import { queryKeys } from "@/shared/api/query-keys";

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const formatDateInput = (value: Date) => {
	const year = value.getFullYear();
	const month = String(value.getMonth() + 1).padStart(2, "0");
	const date = String(value.getDate()).padStart(2, "0");
	return `${year}-${month}-${date}`;
};

const getDayRange = (dateValue: string) => {
	const [year, month, date] = dateValue.split("-").map(Number);
	const start = new Date(year, month - 1, date);
	const end = new Date(year, month - 1, date + 1);

	return {
		endAt: end.toISOString(),
		startAt: start.toISOString(),
	};
};

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

function Panel({
	action,
	children,
	subtitle,
	title,
}: {
	action?: ReactNode;
	children: ReactNode;
	subtitle?: string;
	title: string;
}) {
	return (
		<section className="ops-card">
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-sm font-semibold">{title}</h2>
					{subtitle ? (
						<div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
					) : null}
				</div>
				{action}
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}

function MetricCard({
	detail,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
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

	return (
		<div
			className={`rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${toneClass}`}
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
}

function StatTile({
	detail,
	label,
	value,
}: {
	detail?: string;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-sm border border-white/10 bg-white/[0.035] px-3 py-3">
			<div className="text-xs uppercase text-sky-200/80">{label}</div>
			<div className="ops-value mt-1 font-semibold">{value}</div>
			{detail ? (
				<div className="mt-1 text-xs text-muted-foreground">{detail}</div>
			) : null}
		</div>
	);
}

function ReportSummary({
	ggrPositive,
	report,
}: {
	ggrPositive: boolean;
	report: DailyReport;
}) {
	const pendingQueue =
		report.operations.pendingDeposits + report.operations.pendingWithdrawals;
	const healthLabel =
		pendingQueue > 0
			? `${pendingQueue} wallet request${pendingQueue === 1 ? "" : "s"} waiting`
			: "Wallet queue clear";

	return (
		<div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Business day result</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(report.operations.grossGamingResult)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Stake, payout, cash movement, and operational queues for the selected day.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Stake</div>
							<div className="ops-value mt-1">
								{formatAmount(report.bets.totalStake)}
							</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Payout</div>
							<div className="ops-value mt-1">
								{formatAmount(report.bets.totalPayout)}
							</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Users</div>
							<div className="ops-value mt-1">{report.bets.uniqueUsers}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					ggrPositive
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-rose-300/20 bg-rose-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{ggrPositive ? (
							<ArrowUpRight className="size-5 text-emerald-200" />
						) : (
							<ArrowDownRight className="size-5 text-rose-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{ggrPositive ? "Positive game result" : "Negative game result"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{healthLabel}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function exportDailyReport(date: string, report: DailyReport) {
	downloadCsv(
		`daily-report-${date}.csv`,
		["section", "metric", "value"],
		[
			["range", "startAt", report.range.startAt],
			["range", "endAt", report.range.endAt],
			["bets", "total", report.bets.total],
			["bets", "pending", report.bets.pending],
			["bets", "won", report.bets.won],
			["bets", "lost", report.bets.lost],
			["bets", "cancelled", report.bets.cancelled],
			["bets", "uniqueUsers", report.bets.uniqueUsers],
			["bets", "totalStake", report.bets.totalStake],
			["bets", "totalPayout", report.bets.totalPayout],
			["money", "depositAmount", report.money.depositAmount],
			["money", "withdrawalAmount", report.money.withdrawalAmount],
			["money", "netCash", report.money.netCash],
			["operations", "grossGamingResult", report.operations.grossGamingResult],
			["operations", "pendingDeposits", report.operations.pendingDeposits],
			["operations", "pendingWithdrawals", report.operations.pendingWithdrawals],
			["operations", "newUsers", report.operations.newUsers],
			["draws", "open", report.draws.open],
			["draws", "closed", report.draws.closed],
			["draws", "resulted", report.draws.resulted],
			["draws", "settledToday", report.draws.settledToday],
		],
	);
}

function ReportSection({
	date,
	report,
}: {
	date: string;
	report: DailyReport;
}) {
	const ggrPositive = report.operations.grossGamingResult >= 0;
	const GgrIcon = ggrPositive ? ArrowUpRight : ArrowDownRight;
	const pendingQueue =
		report.operations.pendingDeposits + report.operations.pendingWithdrawals;

	return (
		<div className="space-y-4">
			<div className="flex justify-end">
				<Button
					onClick={() => exportDailyReport(date, report)}
					type="button"
					variant="outline"
				>
					<Download className="size-4" />
					<span>Export CSV</span>
				</Button>
			</div>

			<ReportSummary ggrPositive={ggrPositive} report={report} />

			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<MetricCard
					detail={`${report.bets.total} total bets`}
					icon={Ticket}
					label="Total stake"
					tone={report.bets.totalStake > 0 ? "warning" : "neutral"}
					value={formatAmount(report.bets.totalStake)}
				/>
				<MetricCard
					detail={`${report.bets.won} winning bets`}
					icon={WalletCards}
					label="Total payout"
					tone={report.bets.totalPayout > 0 ? "danger" : "neutral"}
					value={formatAmount(report.bets.totalPayout)}
				/>
				<MetricCard
					detail="Stake minus payout"
					icon={GgrIcon}
					label="Gross gaming result"
					tone={ggrPositive ? "success" : "danger"}
					value={formatAmount(report.operations.grossGamingResult)}
				/>
				<MetricCard
					detail={`${report.operations.newUsers} new users`}
					icon={Users}
					label="Betting users"
					value={String(report.bets.uniqueUsers)}
				/>
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<Panel
					action={
						<Button asChild size="sm" variant="outline">
							<Link search={{ status: "pending" }} to="/bets">
								Pending bets
							</Link>
						</Button>
					}
					subtitle="Ticket state for the selected business day."
					title="Bet performance"
				>
					<div className="grid gap-3 sm:grid-cols-2">
						<StatTile label="Total" value={String(report.bets.total)} />
						<StatTile label="Pending" value={String(report.bets.pending)} />
						<StatTile label="Won" value={String(report.bets.won)} />
						<StatTile label="Lost" value={String(report.bets.lost)} />
					</div>
				</Panel>

				<Panel
					action={
						<Button asChild size="sm" variant="outline">
							<Link
								search={{
									requestStatus: "pending",
									requestType: "withdrawal",
								}}
								to="/wallets"
							>
								Pending withdrawals
							</Link>
						</Button>
					}
					subtitle="Approved cash movement and outstanding wallet queue."
					title="Money movement"
				>
					<div className="grid gap-3 sm:grid-cols-2">
						<StatTile
							detail={`${report.money.approvedDeposits} approved`}
							label="Deposits"
							value={formatAmount(report.money.depositAmount)}
						/>
						<StatTile
							detail={`${report.money.approvedWithdrawals} approved`}
							label="Withdrawals"
							value={formatAmount(report.money.withdrawalAmount)}
						/>
						<StatTile
							label="Net cash"
							value={formatAmount(report.money.netCash)}
						/>
						<StatTile
							detail={`${report.operations.pendingDeposits} deposits / ${report.operations.pendingWithdrawals} withdrawals`}
							label="Pending queue"
							value={String(pendingQueue)}
						/>
					</div>
				</Panel>
			</div>

			<Panel
				subtitle="Draw workflow and customer growth signals."
				title="Operational snapshot"
			>
				<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
					<StatTile
						label="New users"
						value={String(report.operations.newUsers)}
					/>
					<StatTile label="Open draws" value={String(report.draws.open)} />
					<StatTile label="Closed draws" value={String(report.draws.closed)} />
					<StatTile label="Resulted" value={String(report.draws.resulted)} />
					<StatTile
						label="Settled today"
						value={String(report.draws.settledToday)}
					/>
				</div>
			</Panel>
		</div>
	);
}

export function DailyReportPage() {
	const queryClient = useQueryClient();
	const [date, setDate] = useState(formatDateInput(new Date()));
	const reportDate = date || formatDateInput(new Date());
	const range = useMemo(() => getDayRange(reportDate), [reportDate]);
	const report = useQuery({
		queryFn: () => operationsApi.getDailyReport(range),
		queryKey: queryKeys.reports({ daily: range }),
	});

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Reporting</div>
						<h2 className="ops-title mt-1 font-semibold">Daily report</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Stake, payout, cash movement, and draw operations for one business day.
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<label className="flex h-9 items-center gap-2 rounded-sm border border-white/10 bg-black/25 px-3 text-sm shadow-xs">
							<CalendarDays className="size-4 text-sky-200" />
							<input
								className="bg-transparent outline-none"
								onChange={(event) => setDate(event.target.value)}
								type="date"
								value={date}
							/>
						</label>
						<Button
							onClick={() =>
								void queryClient.invalidateQueries({
									queryKey: queryKeys.reports(),
								})
							}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
					</div>
				</div>
			</section>

			{report.isPending ? (
				<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
					<RefreshCcw className="size-4 animate-spin" />
					<span>Loading report</span>
				</div>
			) : report.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(report.error)}
				</div>
			) : (
				<ReportSection date={reportDate} report={report.data} />
			)}
		</div>
	);
}
