import {
	AlertTriangle,
	CheckCircle2,
	type LucideIcon,
	RefreshCcw,
	ShieldAlert,
	Ticket,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type { Bet, WalletRequest } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

const HIGH_VALUE_BET_THRESHOLD = 100_000;
const LARGE_WITHDRAWAL_THRESHOLD = 100_000;

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

const groupCount = <T,>(
	rows: T[],
	getKey: (row: T) => string | null | undefined,
) => {
	const counts = new Map<string, number>();

	for (const row of rows) {
		const key = getKey(row);

		if (key) {
			counts.set(key, (counts.get(key) ?? 0) + 1);
		}
	}

	return [...counts.entries()]
		.filter(([, count]) => count > 1)
		.sort((a, b) => b[1] - a[1]);
};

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

function SummaryStrip({
	largeWithdrawals,
	riskCount,
}: {
	largeWithdrawals: number;
	riskCount: number;
}) {
	const clear = riskCount === 0;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Risk monitor</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{clear ? "All clear" : `${riskCount} signal${riskCount === 1 ? "" : "s"}`}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Watch high-value bets, large withdrawals, duplicate transaction references, and repeated pending request patterns.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-2 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Bet threshold</div>
							<div className="ops-value mt-1">
								{formatAmount(HIGH_VALUE_BET_THRESHOLD)}
							</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Withdrawal threshold</div>
							<div className="ops-value mt-1">
								{formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}
							</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					clear
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-amber-300/25 bg-amber-300/10"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{clear ? (
							<CheckCircle2 className="size-5 text-emerald-200" />
						) : (
							<ShieldAlert className="size-5 text-amber-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{clear ? "No operator risk queue" : "Operator review required"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{clear
								? "Keep monitoring as new bets and wallet requests arrive."
								: `${largeWithdrawals} large withdrawal${largeWithdrawals === 1 ? "" : "s"} should be reconciled before approval.`}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function Panel({
	children,
	description,
	title,
}: {
	children: React.ReactNode;
	description: string;
	title: string;
}) {
	return (
		<section className="ops-card overflow-hidden">
			<div className="border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{title}</h2>
				<div className="mt-1 text-xs text-muted-foreground">{description}</div>
			</div>
			<div className="p-4">{children}</div>
		</section>
	);
}

function EmptySignal({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex items-start gap-3 rounded-sm border border-emerald-300/20 bg-emerald-300/8 px-3 py-3 text-sm text-emerald-100">
			<CheckCircle2 className="mt-0.5 size-4 shrink-0" />
			<div>{children}</div>
		</div>
	);
}

function HighValueBets({ rows }: { rows: Bet[] }) {
	if (rows.length === 0) {
		return <EmptySignal>No high-value pending bets found.</EmptySignal>;
	}

	return (
		<div className="space-y-2">
			{rows.map((bet) => (
				<div
					className="rounded-sm border border-amber-300/20 bg-amber-300/8 px-3 py-3"
					key={bet.id}
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<div className="font-semibold">#{bet.number}</div>
								<span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20">
									pending
								</span>
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								User {bet.userId}
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								Draw {bet.drawId} / {formatDateTime(bet.createdAt)}
							</div>
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<div className="text-right">
								<div className="ops-value">{formatAmount(bet.amount)}</div>
								<div className="text-xs text-muted-foreground">stake</div>
							</div>
							<Button asChild size="sm" variant="outline">
								<Link search={{ userId: bet.userId }} to="/bets">
									Inspect
								</Link>
							</Button>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

function LargeWithdrawals({ rows }: { rows: WalletRequest[] }) {
	if (rows.length === 0) {
		return <EmptySignal>No large pending withdrawals found.</EmptySignal>;
	}

	return (
		<div className="space-y-2">
			{rows.map((request) => (
				<div
					className="rounded-sm border border-rose-300/20 bg-rose-300/8 px-3 py-3"
					key={request.id}
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="font-semibold">{request.userName}</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								{request.userEmail} / {request.paymentMethod}
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								Ref {request.paymentReference ?? "-"} / {formatDateTime(request.createdAt)}
							</div>
							{request.paymentProofUrl ? (
								<a
									className="mt-2 inline-flex text-xs font-medium text-primary hover:underline"
									href={request.paymentProofUrl}
									rel="noreferrer"
									target="_blank"
								>
									View proof
								</a>
							) : null}
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<div className="text-right">
								<div className="ops-value">{formatAmount(request.amount)}</div>
								<div className="text-xs text-muted-foreground">withdrawal</div>
							</div>
							<Button asChild size="sm" variant="outline">
								<Link
									search={{
										requestStatus: "pending",
										requestType: "withdrawal",
										userId: request.userId,
									}}
									to="/wallets"
								>
									Review
								</Link>
							</Button>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

function RepeatedValues({
	empty,
	rows,
	title,
	to,
}: {
	empty: string;
	rows: [string, number][];
	title: string;
	to: "reference" | "user";
}) {
	if (rows.length === 0) {
		return <EmptySignal>{empty}</EmptySignal>;
	}

	return (
		<div className="space-y-2">
			{rows.map(([value, count]) => (
				<div
					className="rounded-sm border border-amber-300/20 bg-amber-300/8 px-3 py-3"
					key={value}
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="truncate font-semibold">{value}</div>
							<div className="mt-1 text-xs text-muted-foreground">{title}</div>
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<div className="rounded-md bg-amber-50 px-2 py-1 text-sm font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
								{count} hits
							</div>
							<Button asChild size="sm" variant="outline">
								<Link
									search={
										to === "reference"
											? { paymentReference: value, requestStatus: "pending" }
											: { requestStatus: "pending", userId: value }
									}
									to="/wallets"
								>
									Review
								</Link>
							</Button>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

export function RiskPage() {
	const queryClient = useQueryClient();
	const [betsQuery, walletRequestsQuery] = useQueries({
		queries: [
			{
				queryFn: () => operationsApi.listBets({ limit: 100, status: "pending" }),
				queryKey: queryKeys.bets({ limit: 100, status: "pending" }),
			},
			{
				queryFn: () =>
					operationsApi.listWalletRequests({ limit: 100, status: "pending" }),
				queryKey: queryKeys.walletRequests({ limit: 100, status: "pending" }),
			},
		],
	});
	const bets = betsQuery.data ?? [];
	const walletRequests = walletRequestsQuery.data ?? [];
	const highValueBets = bets
		.filter((bet) => bet.amount >= HIGH_VALUE_BET_THRESHOLD)
		.sort((a, b) => b.amount - a.amount)
		.slice(0, 10);
	const largeWithdrawals = walletRequests
		.filter(
			(request) =>
				request.type === "withdrawal" &&
				request.amount >= LARGE_WITHDRAWAL_THRESHOLD,
		)
		.sort((a, b) => b.amount - a.amount)
		.slice(0, 10);
	const repeatedReferences = groupCount(
		walletRequests,
		(request) => request.paymentReference,
	).slice(0, 10);
	const repeatedUsers = groupCount(
		walletRequests,
		(request) => request.userId,
	).slice(0, 10);
	const riskCount =
		highValueBets.length +
		largeWithdrawals.length +
		repeatedReferences.length +
		repeatedUsers.length;

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex items-start gap-3">
						<div className="flex size-10 items-center justify-center rounded-sm border border-white/10 bg-white/7 text-sky-200">
							<ShieldAlert className="size-5" />
						</div>
						<div>
							<div className="ops-eyebrow">Risk operations</div>
							<h2 className="ops-title mt-1 font-semibold">Monitoring center</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								Prioritize unusual pending bets and wallet request patterns.
							</p>
						</div>
					</div>
					<Button
						onClick={() =>
							void Promise.all([
								queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
								queryClient.invalidateQueries({
									queryKey: queryKeys.walletRequests(),
								}),
							])
						}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
				<SummaryStrip
					largeWithdrawals={largeWithdrawals.length}
					riskCount={riskCount}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-4">
					<MetricCard
						detail="Total active signals"
						icon={ShieldAlert}
						label="Risk signals"
						tone={riskCount > 0 ? "warning" : "success"}
						value={String(riskCount)}
					/>
					<MetricCard
						detail={`>= ${formatAmount(HIGH_VALUE_BET_THRESHOLD)}`}
						icon={Ticket}
						label="High-value bets"
						tone={highValueBets.length > 0 ? "warning" : "neutral"}
						value={String(highValueBets.length)}
					/>
					<MetricCard
						detail={`>= ${formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}`}
						icon={WalletCards}
						label="Large withdrawals"
						tone={largeWithdrawals.length > 0 ? "danger" : "neutral"}
						value={String(largeWithdrawals.length)}
					/>
					<MetricCard
						detail="Duplicate pending refs"
						icon={AlertTriangle}
						label="Repeated refs"
						tone={repeatedReferences.length > 0 ? "warning" : "neutral"}
						value={String(repeatedReferences.length)}
					/>
				</div>
			</section>

			{betsQuery.isError || walletRequestsQuery.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{betsQuery.isError
						? getErrorMessage(betsQuery.error)
						: getErrorMessage(walletRequestsQuery.error)}
				</div>
			) : null}

			<div className="grid gap-4 xl:grid-cols-2">
				<Panel
					description={`Pending bets at or above ${formatAmount(HIGH_VALUE_BET_THRESHOLD)}.`}
					title="High-value pending bets"
				>
					<HighValueBets rows={highValueBets} />
				</Panel>
				<Panel
					description={`Pending withdrawals at or above ${formatAmount(LARGE_WITHDRAWAL_THRESHOLD)}.`}
					title="Large pending withdrawals"
				>
					<LargeWithdrawals rows={largeWithdrawals} />
				</Panel>
				<Panel
					description="Same transaction ID appears more than once in pending wallet requests."
					title="Repeated payment references"
				>
					<RepeatedValues
						empty="No repeated pending payment references found."
						rows={repeatedReferences}
						title="Same reference appears in pending wallet requests."
						to="reference"
					/>
				</Panel>
				<Panel
					description="Same user has multiple pending deposit or withdrawal requests."
					title="Repeated pending request users"
				>
					<RepeatedValues
						empty="No repeated pending request users found."
						rows={repeatedUsers}
						title="Same user has multiple pending wallet requests."
						to="user"
					/>
				</Panel>
			</div>
		</div>
	);
}
