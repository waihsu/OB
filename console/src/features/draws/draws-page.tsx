import {
	Activity,
	CheckCircle2,
	Clock3,
	Flag,
	Loader2,
	Plus,
	RefreshCcw,
	Target,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type { CurrentAdminProfile, Draw, DrawStatus } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

const toDateTimeLocal = (date: Date) => {
	const offsetMs = date.getTimezoneOffset() * 60_000;
	return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const isExpiredOpenDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) <= now;

const displayStatus = (draw: Draw): DrawStatus =>
	isExpiredOpenDraw(draw) ? "closed" : draw.status;

const statusClass: Record<DrawStatus, string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-50 text-slate-700 ring-slate-600/20",
	draft: "bg-amber-50 text-amber-700 ring-amber-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	resulted: "bg-blue-50 text-blue-700 ring-blue-600/20",
	settled: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

const statusFilters: Array<{ label: string; value: DrawStatus | "all" }> = [
	{ label: "All", value: "all" },
	{ label: "Open", value: "open" },
	{ label: "Closed", value: "closed" },
	{ label: "Resulted", value: "resulted" },
	{ label: "Settled", value: "settled" },
];

const LIVE_REFRESH_MS = 30_000;

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

function StatusBadge({ status }: { status: DrawStatus }) {
	return (
		<span className={`status-pill capitalize ${statusClass[status]}`}>
			{status}
		</span>
	);
}

function MetricCard({
	className = "",
	icon: Icon,
	label,
	value,
}: {
	className?: string;
	icon?: typeof Clock3;
	label: string;
	value: string;
}) {
	return (
		<div className={["ops-metric", className].join(" ")}>
			<div className="flex items-center justify-between gap-3">
				<div className="text-xs text-muted-foreground">{label}</div>
				{Icon ? <Icon className="size-4 text-muted-foreground" /> : null}
			</div>
			<div className="ops-value mt-1">{value}</div>
		</div>
	);
}

const formatClockTime = (value: number) =>
	new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	}).format(value);

function ThaiStockPanel({ canOperate }: { canOperate: boolean }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [now, setNow] = useState(Date.now());
	const live = useQuery({
		queryFn: operationsApi.getThaiStockLive,
		queryKey: queryKeys.thaiStockLive(),
		refetchInterval: LIVE_REFRESH_MS,
	});
	const syncDraws = useMutation({
		mutationFn: operationsApi.syncThaiStockDraws,
		onSuccess: async (result) => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.audit() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.thaiStockLive() });
			showToast({
				message: `Created ${result.created}, updated ${result.updated}, results ${result.resulted}.`,
				title: "Thai stock synced",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Thai stock sync failed",
				tone: "error",
			});
		},
	});
	const payload = live.data;
	const refreshProgress = useMemo(() => {
		if (!live.dataUpdatedAt) {
			return 0;
		}

		return Math.min(100, Math.max(0, ((now - live.dataUpdatedAt) / LIVE_REFRESH_MS) * 100));
	}, [live.dataUpdatedAt, now]);
	const twodKey = `${payload?.live.twod ?? "--"}-${payload?.live.time ?? "loading"}`;

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1_000);

		return () => window.clearInterval(timer);
	}, []);

	return (
		<section className="ops-card">
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">Thai stock 2D</div>
					<h2 className="ops-title-sm mt-1">Live draw feed</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Live SET data and official draw slots from Thai Stock 2D.
					</p>
				</div>
				<Button
					disabled={!canOperate || syncDraws.isPending}
					onClick={() => syncDraws.mutate()}
					type="button"
					variant="outline"
				>
					{syncDraws.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<RefreshCcw className="size-4" />
					)}
					<span>Sync</span>
				</Button>
			</div>
			<div className="h-1 origin-left bg-secondary transition-[width] duration-1000 ease-linear" style={{ width: `${100 - refreshProgress}%` }} />
			<div className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-5">
				<div className="ops-metric border-secondary/30 bg-secondary/10">
					<div className="flex items-center justify-between gap-3">
						<div className="text-xs text-muted-foreground">Live 2D</div>
						<Activity className={["size-4 text-secondary", live.isFetching ? "animate-pulse" : ""].join(" ")} />
					</div>
					<div className="ops-live-value mt-1" key={twodKey}>
						{payload?.live.twod ?? "--"}
					</div>
				</div>
				<MetricCard label="SET" value={payload?.live.set ?? "--"} />
				<MetricCard label="Value" value={payload?.live.value ?? "--"} />
				<MetricCard
					icon={Clock3}
					label="Feed time"
					value={payload?.live.time || "Loading"}
				/>
				<MetricCard label="Checked" value={formatClockTime(now)} />
			</div>
			{payload?.result.length ? (
				<div className="grid gap-2 border-t border-white/10 p-3 sm:grid-cols-4">
					{payload.result.map((result) => (
						<div className="ops-panel p-3" key={result.open_time}>
							<div className="text-xs text-muted-foreground">{result.open_time}</div>
							<div className="ops-value mt-1">{result.twod}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								SET {result.set}
							</div>
						</div>
					))}
				</div>
			) : null}
			{live.isError || syncDraws.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(live.error ?? syncDraws.error)}
				</div>
			) : null}
		</section>
	);
}

const workflowSteps = [
	{ label: "Open", statuses: ["draft", "open"] },
	{ label: "Closed", statuses: ["closed"] },
	{ label: "Result", statuses: ["resulted"] },
	{ label: "Settled", statuses: ["settled"] },
] as const;

const getCurrentStepIndex = (status: DrawStatus) => {
	if (status === "cancelled") {
		return -1;
	}

	return workflowSteps.findIndex((step) => step.statuses.includes(status as never));
};

const getNextStepText = (draw: Draw) => {
	const status = displayStatus(draw);

	switch (status) {
		case "draft":
			return "Draft draw is not public yet.";
		case "open":
			return "Accepting bets until close time.";
		case "closed":
			return "Enter the two-digit result.";
		case "resulted":
			return "Settle to finalize winners and losers.";
		case "settled":
			return draw.settledAt
				? `Settled ${formatDateTime(draw.settledAt)}.`
				: "Settled.";
		case "cancelled":
			return "Cancelled.";
	}
};

function WorkflowProgress({ draw }: { draw: Draw }) {
	const status = displayStatus(draw);
	const currentIndex = getCurrentStepIndex(status);

	if (status === "cancelled") {
		return (
			<div className="text-xs text-muted-foreground">
				This draw has been cancelled.
			</div>
		);
	}

	return (
		<div className="space-y-2">
			<div className="grid min-w-48 grid-cols-4 gap-1">
				{workflowSteps.map((step, index) => {
					const done = index < currentIndex;
					const active = index === currentIndex;

					return (
						<div
							className={[
								"h-1.5 rounded-sm",
								done || active ? "bg-secondary" : "bg-white/10",
							].join(" ")}
							key={step.label}
							title={step.label}
						/>
					);
				})}
			</div>
			<div className="text-xs text-muted-foreground">{getNextStepText(draw)}</div>
		</div>
	);
}

function DrawCreateForm({ canOperate }: { canOperate: boolean }) {
	const now = useMemo(() => new Date(), []);
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [name, setName] = useState("Daily draw");
	const [openAt, setOpenAt] = useState(toDateTimeLocal(now));
	const [closeAt, setCloseAt] = useState(
		toDateTimeLocal(new Date(now.getTime() + 60 * 60_000)),
	);
	const [status, setStatus] = useState<"draft" | "open">("open");

	const createDraw = useMutation({
		mutationFn: operationsApi.createDraw,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
			showToast({
				message: `${name} is ${status}.`,
				title: "Draw created",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Draw creation failed",
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		createDraw.mutate({
			closeAt: new Date(closeAt).toISOString(),
			name,
			openAt: new Date(openAt).toISOString(),
			status,
		});
	};

	return (
		<form className="ops-card" onSubmit={submit}>
			<div className="border-b border-white/10 px-4 py-3">
				<div className="ops-eyebrow">Schedule</div>
				<h2 className="ops-title-sm mt-1">Create draw</h2>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.3fr)_1fr_1fr_160px]">
				<label className="space-y-1.5">
					<span className="text-sm font-medium">Name</span>
					<input
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setName(event.target.value)}
						required
						value={name}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Open</span>
					<input
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setOpenAt(event.target.value)}
						required
						type="datetime-local"
						value={openAt}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Close</span>
					<input
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setCloseAt(event.target.value)}
						required
						type="datetime-local"
						value={closeAt}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Status</span>
					<select
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setStatus(event.target.value as "draft" | "open")}
						value={status}
					>
						<option value="open">open</option>
						<option value="draft">draft</option>
					</select>
				</label>
			</div>

			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{canOperate ? "Operator access enabled" : "Operator role required"}
				</div>
				<Button disabled={!canOperate || createDraw.isPending} type="submit">
					{createDraw.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Create</span>
				</Button>
			</div>

			{createDraw.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(createDraw.error)}
				</div>
			) : null}
		</form>
	);
}

function DrawActions({ canOperate, draw }: { canOperate: boolean; draw: Draw }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [result, setResult] = useState(draw.result ?? "");
	const status = displayStatus(draw);
	const invalidate = async () => {
		await queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
		await queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
		await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
		await queryClient.invalidateQueries({ queryKey: queryKeys.audit() });
	};
	const closeDraw = useMutation({
		mutationFn: operationsApi.closeDraw,
		onSuccess: async () => {
			await invalidate();
			showToast({
				message: draw.name,
				title: "Draw closed",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Close failed",
				tone: "error",
			});
		},
	});
	const setDrawResult = useMutation({
		mutationFn: operationsApi.setDrawResult,
		onSuccess: async () => {
			await invalidate();
			showToast({
				message: `${draw.name} result ${result}.`,
				title: "Result saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Result failed",
				tone: "error",
			});
		},
	});
	const normalizedResult = result.trim();
	const hasTwoDigitResult = /^\d{2}$/.test(normalizedResult);
	const settleResult = status === "closed" ? normalizedResult : draw.result ?? normalizedResult;
	const settleDrawWithResult = useMutation({
		mutationFn: async () => {
			if (status === "closed") {
				await operationsApi.setDrawResult({
					drawId: draw.id,
					result: normalizedResult,
				});
			}

			return operationsApi.settleDraw(draw.id);
		},
		onSuccess: async (settlement) => {
			await invalidate();
			showToast({
				message: settlement.idempotent
					? `${draw.name} was already settled.`
					: `Winners ${settlement.winningBets}, payout ${formatAmount(settlement.totalPayout)}.`,
				title: "Draw settled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Settlement failed",
				tone: "error",
			});
		},
	});
	const isBusy =
		closeDraw.isPending ||
		setDrawResult.isPending ||
		settleDrawWithResult.isPending;
	const canClose = canOperate && ["draft", "open"].includes(status);
	const canSetResult = canOperate && ["closed", "resulted"].includes(status);
	const canSettle =
		canOperate &&
		((status === "resulted" && Boolean(draw.result)) ||
			(status === "closed" && hasTwoDigitResult));
	const error =
		closeDraw.error ??
		setDrawResult.error ??
		settleDrawWithResult.error;

	return (
		<div className="space-y-2">
			<div className="grid gap-2 lg:grid-cols-[auto_minmax(128px,1fr)_auto] lg:items-center">
				<Button
					disabled={!canClose || isBusy}
					onClick={() => closeDraw.mutate(draw.id)}
					size="sm"
					type="button"
					variant="outline"
				>
					<Flag className="size-4" />
					<span>Close</span>
				</Button>
				<div className="grid grid-cols-[64px_1fr] gap-2">
					<input
						className="ops-input h-7 text-center"
						disabled={!canSetResult || isBusy}
						inputMode="numeric"
						maxLength={2}
						onChange={(event) =>
							setResult(event.target.value.replace(/\D/g, "").slice(0, 2))
						}
						placeholder="00"
						value={result}
					/>
					<Button
						disabled={!canSetResult || isBusy || result.length !== 2}
						onClick={() => setDrawResult.mutate({ drawId: draw.id, result })}
						size="sm"
						type="button"
						variant="outline"
					>
						<Target className="size-4" />
						<span>Result</span>
					</Button>
				</div>
				<ConfirmActionButton
					confirmLabel="Settle draw"
					description={
						<span>
							Settle{" "}
							<span className="font-medium text-foreground">{draw.name}</span>{" "}
							with result{" "}
							<span className="font-medium text-foreground">
								{settleResult || "--"}
							</span>
							. Winning bets will be credited and pending bets will be finalized.
						</span>
					}
					disabled={!canSettle || isBusy}
					isBusy={settleDrawWithResult.isPending}
					onConfirm={() => settleDrawWithResult.mutate()}
					size="sm"
					title="Confirm draw settlement"
				>
					{settleDrawWithResult.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<CheckCircle2 className="size-4" />
					)}
					<span>Settle</span>
				</ConfirmActionButton>
			</div>
			{error ? (
				<div className="text-xs text-destructive">{getErrorMessage(error)}</div>
			) : null}
			{settleDrawWithResult.data ? (
				<div className="text-xs text-muted-foreground">
					{settleDrawWithResult.data.idempotent
						? "Already settled."
						: `Winners ${settleDrawWithResult.data.winningBets}, losers ${settleDrawWithResult.data.losingBets}, payout ${formatAmount(settleDrawWithResult.data.totalPayout)}.`}
				</div>
			) : null}
		</div>
	);
}

function DrawMobileCard({
	canOperate,
	draw,
}: {
	canOperate: boolean;
	draw: Draw;
}) {
	const status = displayStatus(draw);

	return (
		<div className="ops-panel p-4">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<div className="truncate font-semibold">{draw.name}</div>
					<div className="mt-1 break-all text-xs text-muted-foreground">{draw.id}</div>
				</div>
				<StatusBadge status={status} />
			</div>
			<div className="mt-4 grid gap-2">
				<MetricCard label="Open" value={formatDateTime(draw.openAt)} />
				<MetricCard label="Close" value={formatDateTime(draw.closeAt)} />
				<MetricCard label="Result" value={draw.result ?? "--"} />
			</div>
			<div className="mt-4">
				<WorkflowProgress draw={draw} />
			</div>
			<div className="mt-4">
				<DrawActions canOperate={canOperate} draw={draw} />
			</div>
		</div>
	);
}

function DrawList({
	canOperate,
	draws,
	isLoading,
}: {
	canOperate: boolean;
	draws: Draw[];
	isLoading: boolean;
}) {
	if (isLoading) {
		return (
			<div className="ops-card flex items-center gap-2 p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading draws</span>
			</div>
		);
	}

	if (draws.length === 0) {
		return (
			<div className="ops-card p-8 text-center text-sm text-muted-foreground">
				No draws match this filter.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Draw lifecycle</h2>
				<div className="text-xs text-muted-foreground">
					{formatAmount(draws.length)} visible
				</div>
			</div>
			<div className="grid gap-3 p-3 md:hidden">
				{draws.map((draw) => (
					<DrawMobileCard canOperate={canOperate} draw={draw} key={draw.id} />
				))}
			</div>
			<div className="hidden overflow-x-auto md:block">
				<table className="table-sticky min-w-[1160px] w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">Draw</th>
							<th className="px-4 py-3 font-medium">Status</th>
							<th className="px-4 py-3 font-medium">Schedule</th>
							<th className="px-4 py-3 font-medium">Result</th>
							<th className="px-4 py-3 font-medium">Workflow</th>
							<th className="px-4 py-3 font-medium">Actions</th>
						</tr>
					</thead>
					<tbody>
						{draws.map((draw) => {
							const status = displayStatus(draw);

							return (
								<tr className="border-t border-white/8 align-top hover:bg-white/[0.03]" key={draw.id}>
									<td className="px-4 py-4">
										<div className="font-medium">{draw.name}</div>
										<div className="mt-1 max-w-56 truncate text-xs text-muted-foreground">
											{draw.id}
										</div>
									</td>
									<td className="px-4 py-4">
										<div className="space-y-2">
											<StatusBadge status={status} />
											{isExpiredOpenDraw(draw) ? (
												<div className="text-xs text-amber-200">
													Auto-close pending refresh
												</div>
											) : null}
										</div>
									</td>
									<td className="px-4 py-4">
										<div className="space-y-1 text-xs text-muted-foreground">
											<div>
												<span className="text-foreground">Open</span>{" "}
												{formatDateTime(draw.openAt)}
											</div>
											<div>
												<span className="text-foreground">Close</span>{" "}
												{formatDateTime(draw.closeAt)}
											</div>
										</div>
									</td>
									<td className="px-4 py-4">
										<div className="flex size-10 items-center justify-center rounded-sm border border-white/10 bg-white/5 font-mono text-base font-semibold">
											{draw.result ?? "--"}
										</div>
									</td>
									<td className="px-4 py-4">
										<WorkflowProgress draw={draw} />
									</td>
									<td className="px-4 py-4">
										<DrawActions canOperate={canOperate} draw={draw} />
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</section>
	);
}

export function DrawsPage() {
	const queryClient = useQueryClient();
	const [page, setPage] = useState(0);
	const [statusFilter, setStatusFilter] = useState<DrawStatus | "all">("all");
	const pagedFilters = useMemo(
		() => ({
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
			status: statusFilter === "all" ? undefined : statusFilter,
		}),
		[page, statusFilter],
	);
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canOperate = profile?.role === "admin" || profile?.role === "operator";
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws(pagedFilters),
		queryKey: queryKeys.draws(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(draws.data), [draws.data]);
	const hasNext = hasNextPage(draws.data);
	const openCount = rows.filter((draw) => displayStatus(draw) === "open").length;
	const closedCount = rows.filter((draw) => displayStatus(draw) === "closed").length;
	const resultedCount = rows.filter((draw) => draw.status === "resulted").length;
	const settledCount = rows.filter((draw) => draw.status === "settled").length;

	return (
		<div className="space-y-4">
			<ThaiStockPanel canOperate={canOperate} />

			<section className="ops-card">
				<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Draw operations</div>
						<h2 className="ops-title-sm mt-1">Draw management</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Create, close, result, and settle draws with a clear lifecycle.
						</p>
					</div>
					<Button
						onClick={() =>
							void queryClient.invalidateQueries({ queryKey: queryKeys.draws() })
						}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
				<div className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-5">
					<MetricCard icon={Clock3} label="Open" value={String(openCount)} />
					<MetricCard label="Needs result" value={String(closedCount)} />
					<MetricCard label="Ready to settle" value={String(resultedCount)} />
					<MetricCard label="Settled" value={String(settledCount)} />
					<MetricCard label="Visible" value={String(rows.length)} />
				</div>
				<div className="flex flex-wrap gap-2 border-t border-white/10 px-3 py-3">
					{statusFilters.map((filter) => (
						<button
							className={[
								"h-8 rounded-sm border px-3 text-sm font-semibold transition",
								statusFilter === filter.value
									? "border-primary/70 bg-primary text-primary-foreground"
									: "border-white/10 bg-white/6 text-muted-foreground hover:bg-white/10 hover:text-foreground",
							].join(" ")}
							key={filter.value}
							onClick={() => {
								setPage(0);
								setStatusFilter(filter.value);
							}}
							type="button"
						>
							{filter.label}
						</button>
					))}
				</div>
			</section>

			<DrawCreateForm canOperate={canOperate} />

			{draws.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(draws.error)}
				</div>
			) : null}

			<DrawList
				canOperate={canOperate}
				draws={rows}
				isLoading={draws.isPending}
			/>
			<PaginationControls
				hasNext={hasNext}
				isLoading={draws.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
