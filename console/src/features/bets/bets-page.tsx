import {
	Ban,
	Banknote,
	Clock3,
	Download,
	Loader2,
	type LucideIcon,
	Plus,
	RefreshCcw,
	Search,
	Ticket,
	WalletCards,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type {
	Bet,
	BetFilters,
	BetStatus,
	CurrentAdminProfile,
	Draw,
	DrawStatus,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { downloadCsv } from "@/shared/export/csv";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

const SAVED_BET_FILTER_VIEWS_KEY = "ob.bets-filter-views";

type SavedBetFilterView = {
	filters: BetFilters;
	name: string;
};

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const createClientIdempotencyKey = () =>
	typeof crypto !== "undefined" && "randomUUID" in crypto
		? crypto.randomUUID()
		: `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

const displayDrawStatus = (draw?: Draw): DrawStatus | "unknown" => {
	if (!draw) {
		return "unknown";
	}

	if (draw.status === "open" && !isBettableDraw(draw)) {
		return "closed";
	}

	return draw.status;
};

const loadSavedBetFilterViews = (): SavedBetFilterView[] => {
	if (typeof window === "undefined") {
		return [];
	}

	try {
		const raw = window.localStorage.getItem(SAVED_BET_FILTER_VIEWS_KEY);
		return raw ? (JSON.parse(raw) as SavedBetFilterView[]) : [];
	} catch {
		return [];
	}
};

const saveBetFilterViews = (views: SavedBetFilterView[]) => {
	if (typeof window === "undefined") {
		return;
	}

	try {
		window.localStorage.setItem(
			SAVED_BET_FILTER_VIEWS_KEY,
			JSON.stringify(views),
		);
	} catch {
		// localStorage can be unavailable in private or restricted contexts.
	}
};

const statusClass: Record<BetStatus, string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	lost: "bg-slate-50 text-slate-700 ring-slate-600/20",
	pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
	won: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

const drawStatusClass: Record<DrawStatus | "unknown", string> = {
	cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
	closed: "bg-slate-50 text-slate-700 ring-slate-600/20",
	draft: "bg-amber-50 text-amber-700 ring-amber-600/20",
	open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
	resulted: "bg-blue-50 text-blue-700 ring-blue-600/20",
	settled: "bg-violet-50 text-violet-700 ring-violet-600/20",
	unknown: "bg-slate-50 text-slate-700 ring-slate-600/20",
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

function StatusBadge({ status }: { status: BetStatus }) {
	return (
		<span className={`status-pill capitalize ${statusClass[status]}`}>
			{status}
		</span>
	);
}

function DrawStatusBadge({ status }: { status: DrawStatus | "unknown" }) {
	return (
		<span className={`status-pill capitalize ${drawStatusClass[status]}`}>
			{status}
		</span>
	);
}

function MetricCard({
	detail,
	icon: Icon = Ticket,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	icon?: LucideIcon;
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

function BetsSummaryStrip({
	awaitingSettlementCount,
	openDraws,
	pendingCount,
	totalAmount,
}: {
	awaitingSettlementCount: number;
	openDraws: number;
	pendingCount: number;
	totalAmount: number;
}) {
	const attentionCount = pendingCount + awaitingSettlementCount;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_340px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Live bet desk</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(totalAmount)}
						</div>
						<div className="mt-2 text-sm text-muted-foreground">
							Listed stake across the current filtered bet view.
						</div>
					</div>
					<div className="grid min-w-[230px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Open</div>
							<div className="ops-value mt-1">{openDraws}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Pending</div>
							<div className="ops-value mt-1">{pendingCount}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Settle</div>
							<div className="ops-value mt-1">{awaitingSettlementCount}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					attentionCount > 0
						? "border-amber-300/25 bg-amber-300/10"
						: "border-emerald-300/20 bg-emerald-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<Ticket className="size-5 text-sky-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">
							{attentionCount > 0 ? "Review active exposure" : "No active bet queue"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{attentionCount > 0
								? "Use filters below to isolate pending, resulted, or high stake positions."
								: "New entries will appear here as operators submit bets."}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

const getBetContext = (bet: Bet, draw?: Draw) => {
	if (!draw) {
		return "Draw details unavailable.";
	}

	if (bet.status !== "pending") {
		return "Finalized.";
	}

	switch (displayDrawStatus(draw)) {
		case "draft":
			return "Draw is still draft.";
		case "open":
			return "Waiting for draw close.";
		case "closed":
			return "Waiting for result entry.";
		case "resulted":
			return "Result entered; settle next.";
		case "settled":
			return "Draw settled; refresh if status is still pending.";
		case "cancelled":
			return "Draw cancelled.";
		case "unknown":
			return "Draw details unavailable.";
	}
};

function DrawContext({ bet, draw }: { bet: Bet; draw?: Draw }) {
	const drawStatus = displayDrawStatus(draw);

	return (
		<div className="min-w-0">
			<div className="truncate font-medium">{draw?.name ?? bet.drawId}</div>
			<div className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
				{bet.drawId}
			</div>
			<div className="mt-2 flex flex-wrap items-center gap-2">
				<DrawStatusBadge status={drawStatus} />
				<span className="text-xs text-muted-foreground">
					Result {draw?.result ?? "--"}
				</span>
			</div>
			<div className="mt-2 text-xs text-muted-foreground">
				{getBetContext(bet, draw)}
			</div>
		</div>
	);
}

function BetEntryForm({
	canOperate,
	openDraws,
}: {
	canOperate: boolean;
	openDraws: Draw[];
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [drawId, setDrawId] = useState(openDraws[0]?.id ?? "");
	const [userId, setUserId] = useState("");
	const [number, setNumber] = useState("");
	const [amount, setAmount] = useState("1000");
	const [odds, setOdds] = useState("");
	const [feedback, setFeedback] = useState<string | null>(null);
	const placeBet = useMutation({
		mutationFn: operationsApi.placeBet,
		onSuccess: async (result) => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			setNumber("");
			setAmount("1000");
			setFeedback(
				result.idempotent
					? "Bet was already placed. No duplicate debit was created."
					: "Bet placed successfully.",
			);
			showToast({
				message: result.idempotent
					? `#${number} was already processed.`
					: `#${number} for ${formatAmount(Number(amount))}`,
				title: result.idempotent ? "Bet already processed" : "Bet placed",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Bet could not be placed",
				tone: "error",
			});
		},
	});

	const selectedDrawId = drawId || openDraws[0]?.id || "";
	const selectedDraw = openDraws.find((draw) => draw.id === selectedDrawId);
	const canSubmit =
		canOperate &&
		!placeBet.isPending &&
		Boolean(selectedDrawId) &&
		Boolean(userId.trim()) &&
		number.length === 2 &&
		Number(amount) > 0;

	useEffect(() => {
		if (drawId && !openDraws.some((draw) => draw.id === drawId)) {
			setDrawId(openDraws[0]?.id ?? "");
		}
	}, [drawId, openDraws]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFeedback(null);
		placeBet.mutate({
			amount: Number(amount),
			drawId: selectedDrawId,
			idempotencyKey: createClientIdempotencyKey(),
			number,
			odds: odds ? Number(odds) : undefined,
			userId,
		});
	};

	return (
		<form className="ops-card" onSubmit={submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">Entry desk</div>
					<h2 className="ops-title-sm mt-1">Place bet</h2>
					<p className="mt-0.5 text-sm text-muted-foreground">
						Manual operator entry for active draws only.
					</p>
				</div>
				<div className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-sm">
					<span className="text-muted-foreground">Total stake </span>
					<span className="font-semibold">{formatAmount(Number(amount) || 0)}</span>
				</div>
			</div>
			<div className="grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.3fr)_minmax(220px,1fr)_90px_160px_120px]">
				<label className="space-y-1.5">
					<span className="text-sm font-medium">Open draw</span>
					<select
						className="ops-input"
						disabled={!canOperate || placeBet.isPending || openDraws.length === 0}
						onChange={(event) => setDrawId(event.target.value)}
						required
						value={selectedDrawId}
					>
						{openDraws.map((draw) => (
							<option key={draw.id} value={draw.id}>
								{draw.name} · closes {formatDateTime(draw.closeAt)}
							</option>
						))}
					</select>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">User ID</span>
					<input
						className="ops-input"
						disabled={!canOperate || placeBet.isPending}
						onChange={(event) => setUserId(event.target.value)}
						placeholder="player user id"
						required
						value={userId}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Number</span>
					<input
						className="ops-input text-center"
						disabled={!canOperate || placeBet.isPending}
						inputMode="numeric"
						maxLength={2}
						onChange={(event) =>
							setNumber(event.target.value.replace(/\D/g, "").slice(0, 2))
						}
						placeholder="00"
						required
						value={number}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Amount</span>
					<input
						className="ops-input"
						disabled={!canOperate || placeBet.isPending}
						min={1}
						onChange={(event) => setAmount(event.target.value)}
						required
						type="number"
						value={amount}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Odds</span>
					<input
						className="ops-input"
						disabled={!canOperate || placeBet.isPending}
						min={1}
						onChange={(event) => setOdds(event.target.value)}
						placeholder="80"
						type="number"
						value={odds}
					/>
				</label>
			</div>

			<div className="flex flex-wrap gap-2 border-t border-white/10 px-4 py-2.5">
				{[1000, 5000, 10_000, 50_000].map((quickAmount) => (
					<button
						className={[
							"h-8 rounded-sm border px-3 text-sm font-semibold transition",
							amount === String(quickAmount)
								? "border-secondary/70 bg-secondary text-secondary-foreground"
								: "border-white/10 bg-white/6 text-muted-foreground hover:bg-white/10 hover:text-foreground",
						].join(" ")}
						disabled={!canOperate || placeBet.isPending}
						key={quickAmount}
						onClick={() => setAmount(String(quickAmount))}
						type="button"
					>
						{formatAmount(quickAmount)}
					</button>
				))}
			</div>

			{selectedDraw ? (
				<div className="border-t border-white/10 px-4 py-2.5 text-sm">
					<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<span className="font-medium">{selectedDraw.name}</span>
							<span className="text-muted-foreground">
								{" "}
								closes {formatDateTime(selectedDraw.closeAt)}
							</span>
						</div>
						<div className="flex items-center gap-2">
							<DrawStatusBadge status={displayDrawStatus(selectedDraw)} />
							<span className="text-muted-foreground">
								Result {selectedDraw.result ?? "--"}
							</span>
						</div>
					</div>
				</div>
			) : null}

			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{openDraws.length === 0
						? "No active draw is open for betting."
						: canOperate
							? "Operator access enabled"
							: "Operator role required"}
				</div>
				<Button disabled={!canSubmit} type="submit">
					{placeBet.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Place bet</span>
				</Button>
			</div>

			{placeBet.isError || feedback ? (
				<div
					className={`border-t border-white/10 px-4 py-3 text-sm ${
						placeBet.isError ? "text-destructive" : "text-muted-foreground"
					}`}
				>
					{placeBet.isError ? getErrorMessage(placeBet.error) : feedback}
				</div>
			) : null}
		</form>
	);
}

function BetFiltersForm({
	filters,
	onChange,
}: {
	filters: BetFilters;
	onChange: (filters: BetFilters) => void;
}) {
	const [draft, setDraft] = useState({
		drawId: filters.drawId ?? "",
		number: filters.number ?? "",
		status: filters.status ?? "",
		userId: filters.userId ?? "",
	});

	useEffect(() => {
		setDraft({
			drawId: filters.drawId ?? "",
			number: filters.number ?? "",
			status: filters.status ?? "",
			userId: filters.userId ?? "",
		});
	}, [filters]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			drawId: draft.drawId || undefined,
			number: draft.number || undefined,
			status: (draft.status || undefined) as BetStatus | undefined,
			userId: draft.userId || undefined,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_150px_120px_1fr_auto]">
				<input
					className="ops-input"
					onChange={(event) => setDraft({ ...draft, drawId: event.target.value })}
					placeholder="Filter by draw id"
					value={draft.drawId}
				/>
				<select
					className="ops-input"
					onChange={(event) => setDraft({ ...draft, status: event.target.value })}
					value={draft.status}
				>
					<option value="">Any status</option>
					<option value="pending">pending</option>
					<option value="cancelled">cancelled</option>
					<option value="won">won</option>
					<option value="lost">lost</option>
				</select>
				<input
					className="ops-input"
					onChange={(event) =>
						setDraft({
							...draft,
							number: event.target.value.replace(/\D/g, "").slice(0, 2),
						})
					}
					placeholder="Number"
					value={draft.number}
				/>
				<input
					className="ops-input"
					onChange={(event) => setDraft({ ...draft, userId: event.target.value })}
					placeholder="Filter by user id"
					value={draft.userId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}

function BetActions({ bet, canOperate }: { bet: Bet; canOperate: boolean }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const cancelBet = useMutation({
		mutationFn: operationsApi.cancelBet,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
			showToast({
				message: `#${bet.number} for ${formatAmount(bet.amount)}`,
				title: "Bet cancelled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Bet could not be cancelled",
				tone: "error",
			});
		},
	});

	return (
		<div className="space-y-2">
			<ConfirmActionButton
				confirmLabel="Cancel bet"
				description={
					<span>
						Cancel bet #{bet.number} for{" "}
						<span className="font-medium text-foreground">
							{formatAmount(bet.amount)}
						</span>
						. The stake will be refunded if the draw is still open.
					</span>
				}
				disabled={!canOperate || bet.status !== "pending" || cancelBet.isPending}
				isBusy={cancelBet.isPending}
				onConfirm={() => cancelBet.mutate(bet.id)}
				size="sm"
				title="Confirm bet cancellation"
				variant="outline"
			>
				{cancelBet.isPending ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<Ban className="size-4" />
				)}
				<span>Cancel</span>
			</ConfirmActionButton>
			{cancelBet.isError ? (
				<div className="text-xs text-destructive">
					{getErrorMessage(cancelBet.error)}
				</div>
			) : null}
		</div>
	);
}

function BetMobileCard({
	bet,
	canOperate,
	draw,
}: {
	bet: Bet;
	canOperate: boolean;
	draw?: Draw;
}) {
	return (
		<div className="ops-panel p-4">
			<div className="flex items-start justify-between gap-3">
				<div>
					<div className="font-semibold">#{bet.number}</div>
					<div className="mt-1 text-xs text-muted-foreground">
						{formatDateTime(bet.createdAt)}
					</div>
				</div>
				<StatusBadge status={bet.status} />
			</div>
			<div className="mt-4">
				<DrawContext bet={bet} draw={draw} />
			</div>
			<div className="mt-4 grid grid-cols-3 gap-2">
				<MetricCard label="Amount" value={formatAmount(bet.amount)} />
				<MetricCard label="Odds" value={String(bet.odds)} />
				<MetricCard label="Payout" value={formatAmount(bet.payout)} />
			</div>
			<div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="min-w-0 truncate text-xs text-muted-foreground">
					User {bet.userId}
				</div>
				<BetActions bet={bet} canOperate={canOperate} />
			</div>
		</div>
	);
}

function BetsTable({
	bets,
	canOperate,
	drawsById,
	isLoading,
}: {
	bets: Bet[];
	canOperate: boolean;
	drawsById: Map<string, Draw>;
	isLoading: boolean;
}) {
	if (isLoading) {
		return (
			<div className="ops-card flex items-center gap-2 p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading bets</span>
			</div>
		);
	}

	if (bets.length === 0) {
		return (
			<div className="ops-card p-8 text-center text-sm text-muted-foreground">
				No bets found.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Bets</h2>
				<div className="text-xs text-muted-foreground">
					{formatAmount(bets.length)} visible
				</div>
			</div>
			<div className="grid gap-3 p-3 lg:hidden">
				{bets.map((bet) => (
					<BetMobileCard
						bet={bet}
						canOperate={canOperate}
						draw={drawsById.get(bet.drawId)}
						key={bet.id}
					/>
				))}
			</div>
			<div className="hidden overflow-x-auto lg:block">
				<table className="table-sticky min-w-[1220px] w-full text-left text-sm">
					<thead className="bg-card text-xs uppercase text-muted-foreground">
						<tr>
							<th className="sticky-col px-4 py-3 font-medium">Number</th>
							<th className="px-4 py-3 font-medium">Draw</th>
							<th className="px-4 py-3 font-medium">Amount</th>
							<th className="px-4 py-3 font-medium">Odds</th>
							<th className="px-4 py-3 font-medium">Payout</th>
							<th className="px-4 py-3 font-medium">Status</th>
							<th className="px-4 py-3 font-medium">User</th>
							<th className="px-4 py-3 font-medium">Created</th>
							<th className="px-4 py-3 font-medium">Actions</th>
						</tr>
					</thead>
					<tbody>
						{bets.map((bet) => (
							<tr className="border-t border-white/8 align-top transition-colors hover:bg-white/[0.03]" key={bet.id}>
								<td className="sticky-col whitespace-nowrap bg-card/95 px-4 py-4">
									<div className="font-semibold">#{bet.number}</div>
									<div className="mt-1 max-w-28 truncate text-xs text-muted-foreground">
										{bet.id}
									</div>
								</td>
								<td className="px-4 py-4">
									<DrawContext bet={bet} draw={drawsById.get(bet.drawId)} />
								</td>
								<td className="px-4 py-4 font-medium">{formatAmount(bet.amount)}</td>
								<td className="px-4 py-4">{bet.odds}</td>
								<td className="px-4 py-4">{formatAmount(bet.payout)}</td>
								<td className="px-4 py-4">
									<StatusBadge status={bet.status} />
								</td>
								<td className="px-4 py-4">
									<div className="max-w-48 truncate text-muted-foreground">
										{bet.userId}
									</div>
								</td>
								<td className="px-4 py-4 text-muted-foreground">
									{formatDateTime(bet.createdAt)}
								</td>
								<td className="px-4 py-4">
									<BetActions bet={bet} canOperate={canOperate} />
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}

function SavedViewsPanel({
	onApply,
	onDelete,
	onSave,
	savedViewName,
	savedViews,
	selectedSavedView,
	setSavedViewName,
}: {
	onApply: (name: string) => void;
	onDelete: (name: string) => void;
	onSave: () => void;
	savedViewName: string;
	savedViews: SavedBetFilterView[];
	selectedSavedView: string;
	setSavedViewName: (name: string) => void;
}) {
	return (
		<div className="ops-card p-3">
			<div className="grid gap-3 xl:grid-cols-[minmax(220px,0.8fr)_minmax(260px,1fr)_auto] xl:items-end">
				<div className="min-w-0">
					<div className="text-sm font-semibold">Saved filter views</div>
					<p className="mt-1 text-sm text-muted-foreground">
						Load or save search setup.
					</p>
				</div>
				<div className="grid gap-2 sm:grid-cols-[minmax(180px,0.8fr)_minmax(180px,1fr)]">
					<select
						className="ops-input"
						onChange={(event) => onApply(event.target.value)}
						value={selectedSavedView}
					>
						<option value="">Load saved view</option>
						{savedViews.map((view) => (
							<option key={view.name} value={view.name}>
								{view.name}
							</option>
						))}
					</select>
					<input
						className="ops-input"
						onChange={(event) => setSavedViewName(event.target.value)}
						placeholder="New view name"
						value={savedViewName}
					/>
				</div>
				<div className="flex flex-wrap gap-2 xl:justify-end">
					<Button onClick={onSave} type="button" variant="outline">
						Save view
					</Button>
					{selectedSavedView ? (
						<Button
							onClick={() => onDelete(selectedSavedView)}
							type="button"
							variant="outline"
						>
							Delete
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}

export function BetsPage({
	initialFilters = {},
}: {
	initialFilters?: BetFilters;
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const initialDrawId = initialFilters.drawId;
	const initialStatus = initialFilters.status;
	const initialNumber = initialFilters.number;
	const initialUserId = initialFilters.userId;
	const [filters, setFilters] = useState<BetFilters>(initialFilters);
	const [page, setPage] = useState(0);
	const [savedViews, setSavedViews] = useState<SavedBetFilterView[]>([]);
	const [savedViewName, setSavedViewName] = useState("");
	const [selectedSavedView, setSelectedSavedView] = useState("");

	useEffect(() => {
		setSavedViews(loadSavedBetFilterViews());
	}, []);

	useEffect(() => {
		setPage(0);
		setFilters({
			drawId: initialDrawId,
			number: initialNumber,
			status: initialStatus,
			userId: initialUserId,
		});
	}, [initialDrawId, initialStatus, initialNumber, initialUserId]);

	const saveCurrentFilters = () => {
		const name = savedViewName.trim();

		if (!name) {
			showToast({
				message: "Enter a name to save this view.",
				title: "Save view",
				tone: "info",
			});
			return;
		}

		const nextViews = [
			...savedViews.filter((view) => view.name !== name),
			{ filters, name },
		];

		saveBetFilterViews(nextViews);
		setSavedViews(nextViews);
		setSavedViewName("");
		setSelectedSavedView(name);
		showToast({
			message: "Filter view saved.",
			title: "Saved view",
			tone: "success",
		});
	};

	const applySavedView = (viewName: string) => {
		setSelectedSavedView(viewName);
		const view = savedViews.find((item) => item.name === viewName);
		if (!view) {
			return;
		}

		setPage(0);
		setFilters(view.filters);
	};

	const deleteSavedView = (name: string) => {
		const nextViews = savedViews.filter((view) => view.name !== name);
		saveBetFilterViews(nextViews);
		setSavedViews(nextViews);
		if (selectedSavedView === name) {
			setSelectedSavedView("");
		}
		showToast({
			message: "Saved view removed.",
			title: "Saved view",
			tone: "info",
		});
	};

	const pagedFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
		}),
		[filters, page],
	);
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canOperate = profile?.role === "admin" || profile?.role === "operator";
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws({ limit: 100 }),
		queryKey: queryKeys.draws({ limit: 100 }),
	});
	const bets = useQuery({
		queryFn: () => operationsApi.listBets(pagedFilters),
		queryKey: queryKeys.bets(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(bets.data), [bets.data]);
	const hasNext = hasNextPage(bets.data);
	const openDraws = useMemo(
		() => (draws.data ?? []).filter((draw) => isBettableDraw(draw)),
		[draws.data],
	);
	const drawsById = useMemo(
		() => new Map((draws.data ?? []).map((draw) => [draw.id, draw])),
		[draws.data],
	);
	const pendingCount = rows.filter((bet) => bet.status === "pending").length;
	const awaitingSettlementCount = rows.filter(
		(bet) =>
			bet.status === "pending" &&
			displayDrawStatus(drawsById.get(bet.drawId)) === "resulted",
	).length;
	const totalAmount = rows.reduce((total, bet) => total + bet.amount, 0);
	const totalPayout = rows.reduce((total, bet) => total + bet.payout, 0);

	const exportBets = () => {
		downloadCsv(
			"bets.csv",
			[
				"id",
				"drawId",
				"drawName",
				"drawStatus",
				"number",
				"amount",
				"odds",
				"payout",
				"status",
				"userId",
				"placedByUserId",
				"cancelledByUserId",
				"cancelledAt",
				"createdAt",
				"updatedAt",
			],
			rows.map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return [
					bet.id,
					bet.drawId,
					draw?.name,
					displayDrawStatus(draw),
					bet.number,
					bet.amount,
					bet.odds,
					bet.payout,
					bet.status,
					bet.userId,
					bet.placedByUserId,
					bet.cancelledByUserId,
					bet.cancelledAt,
					bet.createdAt,
					bet.updatedAt,
				];
			}),
		);
	};

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div className="min-w-0">
						<div className="flex items-center gap-2">
							<Ticket className="size-4 text-sky-200" />
							<h2 className="ops-title">Bet operations</h2>
						</div>
						<p className="mt-1 text-sm text-muted-foreground">
							Place entries, monitor pending exposure, and review recent positions.
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button
							onClick={() => {
								void queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
								void queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
							}}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
						<Button
							disabled={rows.length === 0}
							onClick={exportBets}
							type="button"
							variant="outline"
						>
							<Download className="size-4" />
							<span>Export CSV</span>
						</Button>
					</div>
				</div>
				<BetsSummaryStrip
					awaitingSettlementCount={awaitingSettlementCount}
					openDraws={openDraws.length}
					pendingCount={pendingCount}
					totalAmount={totalAmount}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-5">
					<MetricCard
						detail="Bettable now"
						icon={Clock3}
						label="Open draws"
						tone={openDraws.length > 0 ? "success" : "neutral"}
						value={String(openDraws.length)}
					/>
					<MetricCard
						detail="Current page"
						icon={Ticket}
						label="Pending bets"
						tone={pendingCount > 0 ? "warning" : "neutral"}
						value={String(pendingCount)}
					/>
					<MetricCard
						detail="Resulted draw state"
						icon={RefreshCcw}
						label="Awaiting settle"
						tone={awaitingSettlementCount > 0 ? "warning" : "neutral"}
						value={String(awaitingSettlementCount)}
					/>
					<MetricCard
						detail="Filtered visible rows"
						icon={Banknote}
						label="Listed stake"
						tone={totalAmount > 0 ? "warning" : "neutral"}
						value={formatAmount(totalAmount)}
					/>
					<MetricCard
						detail="Potential payout"
						icon={WalletCards}
						label="Listed payout"
						tone={totalPayout > 0 ? "danger" : "neutral"}
						value={formatAmount(totalPayout)}
					/>
				</div>
			</section>

			<BetEntryForm canOperate={canOperate} openDraws={openDraws} />

			<SavedViewsPanel
				onApply={applySavedView}
				onDelete={deleteSavedView}
				onSave={saveCurrentFilters}
				savedViewName={savedViewName}
				savedViews={savedViews}
				selectedSavedView={selectedSavedView}
				setSavedViewName={setSavedViewName}
			/>

			<BetFiltersForm
				filters={filters}
				onChange={(nextFilters) => {
					setPage(0);
					setFilters(nextFilters);
				}}
			/>

			{bets.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(bets.error)}
				</div>
			) : null}

			<BetsTable
				bets={rows}
				canOperate={canOperate}
				drawsById={drawsById}
				isLoading={bets.isPending}
			/>
			<PaginationControls
				hasNext={hasNext}
				isLoading={bets.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
