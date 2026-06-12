import { Loader2, RefreshCcw, Undo2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	Bet,
	BetStatus,
	Draw,
	DrawStatus,
	LedgerEntry,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

const formatAmount = (value: number) => new Intl.NumberFormat("en-US").format(value);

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

const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

const statusClass: Record<BetStatus | DrawStatus, string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-50 text-slate-700 ring-slate-600/20",
	draft: "bg-slate-50 text-slate-700 ring-slate-600/20",
	lost: "bg-slate-50 text-slate-700 ring-slate-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
	resulted: "bg-sky-50 text-sky-700 ring-sky-600/20",
	settled: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	won: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

function StatusBadge({ status }: { status: BetStatus | DrawStatus }) {
	return (
		<span
			className={`status-pill capitalize ${statusClass[status]}`}
		>
			{status}
		</span>
	);
}

function DrawContext({ draw, fallbackId }: { draw?: Draw; fallbackId: string }) {
	if (!draw) {
		return (
			<div className="min-w-0 flex-1">
				<div className="font-medium">Draw unavailable</div>
				<div className="mt-1 break-all text-xs text-muted-foreground">{fallbackId}</div>
			</div>
		);
	}
	const displayStatus =
		draw.status === "open" && !isBettableDraw(draw) ? "closed" : draw.status;

	return (
		<div className="min-w-0 flex-1">
			<div className="font-medium">{draw.name}</div>
			<div className="mt-1 text-xs text-muted-foreground">
				Closes {formatDateTime(draw.closeAt)}
			</div>
			<div className="mt-2 flex flex-wrap items-center gap-2">
				<StatusBadge status={displayStatus} />
				<span className="text-xs text-muted-foreground">
					Result {draw.result ?? "--"}
				</span>
			</div>
		</div>
	);
}

function BetMetric({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border border-white/10 bg-slate-950/24 px-3 py-2">
			<div className="text-xs text-muted-foreground">{label}</div>
			<div className="numeric mt-1 font-semibold">{value}</div>
		</div>
	);
}

export function BetsPage() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [status, setStatus] = useState<BetStatus | "all">("all");
	const bets = useQuery({
		queryFn: () =>
			operationsApi.listBets(status === "all" ? {} : { status }),
		queryKey: queryKeys.bets(status === "all" ? undefined : { status }),
	});
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws({ limit: 100 }),
		queryKey: queryKeys.draws({ limit: 100 }),
	});
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(),
		queryKey: queryKeys.ledger(),
	});
	const drawsById = useMemo(
		() => new Map((draws.data ?? []).map((draw) => [draw.id, draw])),
		[draws.data],
	);
	const betRows = bets.data ?? [];
	const pendingCount = betRows.filter((bet) => bet.status === "pending").length;
	const wonCount = betRows.filter((bet) => bet.status === "won").length;
	const totalStake = betRows.reduce((sum, bet) => sum + bet.amount, 0);

	const cancelBet = useMutation({
		mutationFn: operationsApi.cancelBet,
		onSuccess: async (_result, betId) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.me() }),
			]);
			const bet = (bets.data ?? []).find((item) => item.id === betId);
			showToast({
				message: bet
					? `#${bet.number} for ${formatAmount(bet.amount)} was cancelled.`
					: "The selected bet was cancelled.",
				title: "Bet cancelled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Cancel failed",
				tone: "error",
			});
		},
	});

	return (
		<div className="space-y-5">
			<section className="surface-header">
				<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
					<div>
						<div className="section-eyebrow">Tickets</div>
						<h2 className="text-xl font-semibold">My Bets</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Review tickets, outcomes, and wallet movements.
						</p>
					</div>
					<div className="grid grid-cols-3 gap-2 sm:min-w-96">
						<BetMetric label="Pending" value={formatAmount(pendingCount)} />
						<BetMetric label="Won" value={formatAmount(wonCount)} />
						<BetMetric label="Stake" value={formatAmount(totalStake)} />
					</div>
				</div>
				<div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,220px)_auto]">
						<select
							className="input-premium h-10 min-w-0"
							onChange={(event) => setStatus(event.target.value as BetStatus | "all")}
							value={status}
						>
							<option value="all">all</option>
							<option value="pending">pending</option>
							<option value="won">won</option>
							<option value="lost">lost</option>
							<option value="cancelled">cancelled</option>
						</select>
						<Button
							onClick={() => {
								void queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
								void queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
								void queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
							}}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
					</div>
			</section>

			<section className="premium-card overflow-hidden">
				<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
					<div className="text-sm font-semibold">Bet history</div>
					<div className="text-xs text-muted-foreground">{formatAmount(betRows.length)} tickets</div>
				</div>
				{bets.isPending ? (
					<div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
						<Loader2 className="size-4 animate-spin" />
						<span>Loading bets</span>
					</div>
				) : bets.isError ? (
					<div className="px-4 py-4 text-sm text-destructive">
						{getErrorMessage(bets.error)}
					</div>
				) : (bets.data ?? []).length === 0 ? (
					<div className="px-4 py-8 text-center text-sm text-muted-foreground">
						No bets match this filter.
					</div>
				) : (
					<div className="grid gap-3 p-3 sm:p-4">
						{betRows.map((bet: Bet) => (
							<div
								className="rounded-lg border border-white/10 bg-white/6 p-4 transition-colors hover:border-emerald-300/35 hover:bg-white/8"
								key={bet.id}
							>
								<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.58fr)_auto] lg:items-center">
									<div className="min-w-0">
										<DrawContext
											draw={drawsById.get(bet.drawId)}
											fallbackId={bet.drawId}
										/>
									</div>
									<div className="grid grid-cols-3 gap-2 text-sm">
										<BetMetric label="Number" value={bet.number} />
										<BetMetric label="Stake" value={formatAmount(bet.amount)} />
										<BetMetric label="Payout" value={formatAmount(bet.payout)} />
									</div>
									<div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
										<StatusBadge status={bet.status} />
										<ConfirmActionButton
											className="w-full sm:w-auto"
											confirmLabel="Cancel bet"
											description={
												<span>
													Cancel bet #{bet.number} for{" "}
													<span className="font-medium text-foreground">
														{formatAmount(bet.amount)}
													</span>
													. Your stake will be refunded if the draw is still open.
												</span>
											}
											disabled={bet.status !== "pending" || cancelBet.isPending}
											isBusy={cancelBet.isPending}
											onConfirm={() => cancelBet.mutate(bet.id)}
											size="sm"
											title="Confirm bet cancellation"
											variant="outline"
										>
											{cancelBet.isPending ? (
												<Loader2 className="size-4 animate-spin" />
											) : (
												<Undo2 className="size-4" />
											)}
											<span>Cancel</span>
										</ConfirmActionButton>
									</div>
								</div>
								<div className="mt-3 text-sm text-muted-foreground">
									Placed {formatDateTime(bet.createdAt)}
								</div>
							</div>
						))}
					</div>
				)}
			</section>

			<section className="premium-card overflow-hidden">
				<div className="border-b border-white/10 px-4 py-3 text-sm font-semibold">Wallet ledger</div>
				{ledger.isPending ? (
					<div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
						<Loader2 className="size-4 animate-spin" />
						<span>Loading ledger</span>
					</div>
				) : ledger.isError ? (
					<div className="px-4 py-4 text-sm text-destructive">
						{getErrorMessage(ledger.error)}
					</div>
				) : (
					<div className="grid gap-3 p-3 sm:p-4">
						{(ledger.data ?? []).map((entry: LedgerEntry) => (
							<div className="premium-panel flex min-w-0 items-center justify-between gap-3 p-4" key={entry.id}>
								<div className="min-w-0">
									<div className="font-medium">{entry.type}</div>
									<div className="mt-1 text-sm text-muted-foreground">
										{formatDateTime(entry.createdAt)}
									</div>
									<div className="mt-1 break-all text-xs text-muted-foreground">
										{entry.referenceId}
									</div>
								</div>
								<div className="shrink-0 text-right">
									<div className="numeric font-semibold">{formatAmount(entry.amount)}</div>
									<div className="mt-1 text-sm text-muted-foreground">
										{formatAmount(entry.balanceAfter)}
									</div>
								</div>
							</div>
						))}
					</div>
				)}
			</section>
		</div>
	);
}
