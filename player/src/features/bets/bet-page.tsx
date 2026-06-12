import { Clock3, Loader2, Plus, RefreshCcw, Receipt, Wallet } from "lucide-react";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	Bet,
	Draw,
	DrawStatus,
	PlayerProfile,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

const createClientIdempotencyKey = () =>
	typeof crypto !== "undefined" && "randomUUID" in crypto
		? crypto.randomUUID()
		: `${Date.now()}-${Math.random().toString(36).slice(2)}`;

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

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

const numberGrid = Array.from({ length: 100 }, (_, index) =>
	String(index).padStart(2, "0"),
);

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

function SelectedNumbers({
	numbers,
	onRemove,
}: {
	numbers: string[];
	onRemove: (value: string) => void;
}) {
	if (numbers.length === 0) {
		return (
			<div className="rounded-lg border border-dashed border-white/15 bg-white/5 px-3 py-4 text-sm text-muted-foreground">
				Selected numbers will appear here.
			</div>
		);
	}

	return (
		<div className="flex flex-wrap gap-2">
			{numbers.map((number) => (
				<button
					className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-400 px-3 text-sm font-semibold text-slate-950 shadow-[0_10px_24px_rgba(16,185,129,0.18)]"
					key={number}
					onClick={() => onRemove(number)}
					type="button"
				>
					<span>{number}</span>
					<span className="text-slate-950/60">x</span>
				</button>
			))}
		</div>
	);
}

function PendingSidebar({
	drawsById,
	rows,
}: {
	drawsById: Map<string, Draw>;
	rows: Bet[];
}) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No active tickets.</div>;
	}

	return (
		<div className="space-y-3">
			{rows.slice(0, 4).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<div className="premium-panel p-3" key={bet.id}>
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="text-sm font-semibold">{draw?.name ?? "Draw unavailable"}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									Number {bet.number} - {formatAmount(bet.amount)}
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

function BetSlipFields({
	amount,
	feedback,
	isBusy,
	isSubmitDisabled,
	limits,
	onAmountChange,
	onNumberRemove,
	placeError,
	selectedNumbers,
	totalStake,
}: {
	amount: string;
	feedback: string | null;
	isBusy: boolean;
	isSubmitDisabled: boolean;
	limits?: { minBet: number };
	onAmountChange: (value: string) => void;
	onNumberRemove: (value: string) => void;
	placeError: unknown;
	selectedNumbers: string[];
	totalStake: number;
}) {
	return (
		<div className="space-y-4">
			<label className="space-y-2">
				<span className="text-sm font-medium">Amount per number</span>
				<input
					className="input-premium"
					min={limits?.minBet ?? 1}
					onChange={(event) => onAmountChange(event.target.value)}
					required
					type="number"
					value={amount}
				/>
			</label>

			<div className="flex flex-wrap gap-2">
				{[100, 500, 1000, 5000].map((quickAmount) => (
					<button
						className={[
							"inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition",
							amount === String(quickAmount)
								? "border-emerald-300 bg-emerald-400 text-slate-950"
								: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
						].join(" ")}
						key={quickAmount}
						onClick={() => onAmountChange(String(quickAmount))}
						type="button"
					>
						{formatAmount(quickAmount)}
					</button>
				))}
			</div>

			<SelectedNumbers numbers={selectedNumbers} onRemove={onNumberRemove} />

			<div className="grid grid-cols-2 gap-2">
				<div className="metric-tile">
					<div className="text-xs text-muted-foreground">Numbers</div>
					<div className="type-title-sm numeric mt-1 font-semibold">{selectedNumbers.length}</div>
				</div>
				<div className="metric-tile">
					<div className="text-xs text-muted-foreground">Total stake</div>
					<div className="type-title-sm numeric mt-1 font-semibold">{formatAmount(totalStake)}</div>
				</div>
			</div>

			<Button
				className="h-12 w-full"
				disabled={isSubmitDisabled}
				type="submit"
			>
				{isBusy ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<Plus className="size-4" />
				)}
				<span>Place bets</span>
			</Button>

			{feedback || placeError ? (
				<div
					className={`rounded-lg border px-3 py-2 text-sm ${
						placeError
							? "border-destructive/30 bg-destructive/10 text-destructive"
							: "bg-muted/40 text-muted-foreground"
					}`}
				>
					{placeError ? getErrorMessage(placeError) : feedback}
				</div>
			) : null}
		</div>
	);
}

export function BetPage() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [meQuery, drawsQuery, betsQuery, limitQuery] = useQueries({
		queries: [
			{
				queryFn: operationsApi.getMe,
				queryKey: queryKeys.me(),
			},
			{
				queryFn: () => operationsApi.listDraws({ limit: 30 }),
				queryKey: queryKeys.draws({ limit: 30 }),
			},
			{
				queryFn: () => operationsApi.listBets({ limit: 8, status: "pending" }),
				queryKey: queryKeys.bets({ limit: 8, status: "pending" }),
			},
			{
				queryFn: operationsApi.getBetLimit,
				queryKey: queryKeys.betLimit(),
			},
		],
	});
	const player = meQuery.data as PlayerProfile | undefined;
	const draws = useMemo(() => drawsQuery.data ?? [], [drawsQuery.data]);
	const pendingBets = useMemo(() => betsQuery.data ?? [], [betsQuery.data]);
	const limits = limitQuery.data;
	const openDraws = useMemo(
		() =>
			draws
				.filter((draw) => isBettableDraw(draw))
				.sort((left, right) => Date.parse(left.closeAt) - Date.parse(right.closeAt)),
		[draws],
	);
	const drawsById = useMemo(
		() => new Map(draws.map((draw) => [draw.id, draw])),
		[draws],
	);
	const [selectedDrawId, setSelectedDrawId] = useState("");
	const [amount, setAmount] = useState("100");
	const [selectedNumbers, setSelectedNumbers] = useState<string[]>([]);
	const [feedback, setFeedback] = useState<string | null>(null);
	const selectedDraw = selectedDrawId ? drawsById.get(selectedDrawId) : undefined;
	const recentNumbers = useMemo(
		() => [...new Set(pendingBets.map((bet) => bet.number))].slice(0, 6),
		[pendingBets],
	);
	const favoriteNumbers = ["07", "11", "22", "77"];
	const suggestedNumbers = ["09", "18", "27", "36"];
	const totalStake = Number(amount || 0) * selectedNumbers.length;
	const walletBalance = player?.walletBalance ?? 0;
	const hasInsufficientBalance = selectedNumbers.length > 0 && totalStake > walletBalance;
	const slipWarning = hasInsufficientBalance
		? `Wallet balance is insufficient. Balance ${formatAmount(walletBalance)}, needed ${formatAmount(totalStake)}.`
		: null;
	const removeNumber = (value: string) =>
		setSelectedNumbers((current) => current.filter((item) => item !== value));

	useEffect(() => {
		if (!selectedDrawId && openDraws[0]) {
			setSelectedDrawId(openDraws[0].id);
		}

		if (selectedDrawId && !openDraws.some((draw) => draw.id === selectedDrawId)) {
			setSelectedDrawId(openDraws[0]?.id ?? "");
		}
	}, [openDraws, selectedDrawId]);

	const placeManyBets = useMutation({
		mutationFn: async (input: {
			amount: number;
			drawId: string;
			idempotencyKey?: string;
			numbers: string[];
		}) => operationsApi.placeBets(input),
		onSuccess: async (result) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.me() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
			]);
			const placedNumbers = new Set(result.entries.map((entry) => entry.bet.number));
			setSelectedNumbers((current) =>
				current.filter((number) => !placedNumbers.has(number)),
			);

			const count = result.entries.length;
			setFeedback(`Placed ${count} bet${count === 1 ? "" : "s"} successfully.`);
			showToast({
				message: `${count} ticket${count === 1 ? "" : "s"} submitted for ${formatAmount(totalStake)}.`,
				title: "Bets placed",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Bets could not be placed",
				tone: "error",
			});
		},
	});
	const submitDisabled =
		placeManyBets.isPending ||
		!selectedDrawId ||
		selectedNumbers.length === 0 ||
		Number(amount) < (limits?.minBet ?? 1) ||
		hasInsufficientBalance;

	const toggleNumber = (value: string) => {
		setSelectedNumbers((current) =>
			current.includes(value)
				? current.filter((item) => item !== value)
				: [...current, value],
		);
	};

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFeedback(null);

		if (!selectedDrawId || selectedNumbers.length === 0) {
			setFeedback("Select an open draw and at least one number.");
			showToast({
				message: "Choose an open draw and at least one number first.",
				title: "Bet slip incomplete",
				tone: "info",
			});
			return;
		}

		if (hasInsufficientBalance) {
			const message =
				slipWarning ?? "Wallet balance is insufficient for this bet slip.";
			setFeedback(message);
			showToast({
				message,
				title: "Insufficient balance",
				tone: "error",
			});
			return;
		}

		// Client-side check for per-number overrides to provide faster feedback
		(async () => {
			try {
				for (const number of selectedNumbers) {
					const data = await operationsApi.getNumberLimit(number);
					const effectiveMax = data?.maxBet ?? limits?.maxBet ?? Infinity;
					if (Number(amount) > effectiveMax) {
						const message = `Amount exceeds per-number max for ${number}. Max ${formatAmount(effectiveMax)}.`;
						setFeedback(message);
						showToast({ message, title: "Limit exceeded", tone: "error" });
						return;
					}
				}

				placeManyBets.mutate({
					amount: Number(amount),
					drawId: selectedDrawId,
					idempotencyKey: createClientIdempotencyKey(),
					numbers: selectedNumbers,
				});
			} catch (err) {
				showToast({ message: getErrorMessage(err), title: "Could not validate limits", tone: "error" });
			}
		})();
	};

	return (
		<form className="space-y-5 pb-56 lg:pb-0" onSubmit={submit}>
			<section className="surface-header">
				<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="section-eyebrow">Bet workstation</div>
						<h1 className="type-title mt-1 font-semibold">Number entry</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							Focused slip, faster number picking, clear total before submit.
						</p>
					</div>
					<div className="grid grid-cols-3 gap-2 sm:min-w-96">
						<div className="metric-tile">
							<div className="flex items-center gap-2 text-xs text-muted-foreground">
								<Wallet className="size-3.5" />
								<span>Balance</span>
							</div>
							<div className="type-title-sm numeric mt-1 font-semibold">{formatAmount(player?.walletBalance)}</div>
						</div>
						<div className="metric-tile">
							<div className="flex items-center gap-2 text-xs text-muted-foreground">
								<Clock3 className="size-3.5" />
								<span>Open</span>
							</div>
							<div className="type-title-sm numeric mt-1 font-semibold">{openDraws.length}</div>
						</div>
						<div className="metric-tile">
							<div className="flex items-center gap-2 text-xs text-muted-foreground">
								<Receipt className="size-3.5" />
								<span>Pending</span>
							</div>
							<div className="type-title-sm numeric mt-1 font-semibold">{pendingBets.length}</div>
						</div>
					</div>
				</div>
			</section>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
				<div className="premium-card min-w-0 p-3 sm:p-5">
					<div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
						<label className="space-y-2">
							<span className="text-sm font-medium">Open draw</span>
							<select
								className="input-premium min-w-0"
								disabled={openDraws.length === 0 || placeManyBets.isPending}
								onChange={(event) => setSelectedDrawId(event.target.value)}
								value={selectedDrawId}
							>
								<option value="">Select draw</option>
								{openDraws.map((draw) => (
									<option key={draw.id} value={draw.id}>
										{draw.name} - bet closes {formatDateTime(draw.closeAt)}
									</option>
								))}
							</select>
						</label>

						<Button
							className="self-end"
							onClick={() => {
								void queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
								void queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
								void queryClient.invalidateQueries({ queryKey: queryKeys.me() });
							}}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
					</div>

					{selectedDraw ? (
						<div className="premium-panel mt-4 p-3 sm:p-4">
							<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
								<div>
									<div className="font-semibold">{selectedDraw.name}</div>
									<div className="mt-1 text-sm text-muted-foreground">
										Bet closes {formatDateTime(selectedDraw.closeAt)} · Result{" "}
										{formatDateTime(getResultTime(selectedDraw))}
									</div>
								</div>
								<div className="flex flex-wrap items-center gap-2">
									<StatusBadge status={selectedDraw.status} />
									<span className="text-sm text-muted-foreground">
										Min {formatAmount(limits?.minBet)} / Max {formatAmount(limits?.maxBet)}
									</span>
								</div>
							</div>
						</div>
					) : (
						<div className="mt-4 rounded-lg border border-amber-300/30 bg-amber-300/12 px-3 py-3 text-sm font-medium text-amber-100">
							No open draw is available right now.
						</div>
					)}

					<div className="mt-5 space-y-2">
						<div className="flex items-center justify-between gap-3">
							<div>
								<div className="text-sm font-semibold">Number board</div>
								<div className="text-xs text-muted-foreground">Tap any number from 00 to 99.</div>
							</div>
							<div className="text-sm font-semibold text-muted-foreground">
								{selectedNumbers.length} selected
							</div>
						</div>

						<div className="flex flex-wrap gap-2">
							{[...favoriteNumbers, ...recentNumbers, ...suggestedNumbers]
								.filter((value, index, values) => values.indexOf(value) === index)
								.slice(0, 12)
								.map((value) => (
									<button
										className={[
											"inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition",
											selectedNumbers.includes(value)
												? "border-emerald-300 bg-emerald-400 text-slate-950"
												: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
										].join(" ")}
										key={value}
										onClick={() => toggleNumber(value)}
										type="button"
									>
										{value}
									</button>
								))}
						</div>

						<div className="grid grid-cols-5 gap-1.5 min-[380px]:gap-2 sm:grid-cols-10">
							{numberGrid.map((value) => {
								const selected = selectedNumbers.includes(value);

								return (
									<button
										className={["number-tile", selected ? "number-tile-selected" : ""].join(" ")}
										key={value}
										onClick={() => toggleNumber(value)}
										type="button"
									>
										{value}
									</button>
								);
							})}
						</div>
					</div>
				</div>

				<aside className="hidden space-y-4 lg:sticky lg:top-32 lg:block lg:self-start">
					<section className="premium-card p-4">
						<div className="section-eyebrow">Bet slip</div>
						<h2 className="type-title-sm mt-1 font-semibold">Selected numbers</h2>

						<div className="mt-4">
							<BetSlipFields
								amount={amount}
								feedback={feedback}
								isBusy={placeManyBets.isPending}
								isSubmitDisabled={submitDisabled}
								limits={limits}
								onAmountChange={setAmount}
								onNumberRemove={removeNumber}
								placeError={placeManyBets.error}
								selectedNumbers={selectedNumbers}
								totalStake={totalStake}
							/>
							{slipWarning ? (
								<div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
									{slipWarning}
								</div>
							) : null}
						</div>
					</section>

					<section className="premium-card p-4">
						<div className="section-eyebrow">Live tickets</div>
						<h3 className="mt-1 text-base font-semibold">Pending bets</h3>
						<div className="mt-4">
							<PendingSidebar drawsById={drawsById} rows={pendingBets} />
						</div>
					</section>
				</aside>
			</section>

			<section className="fixed inset-x-0 bottom-20 z-30 px-3 lg:hidden">
				<div className="premium-card mx-auto max-w-md p-3 shadow-[0_-18px_48px_rgba(0,0,0,0.28)]">
					<div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
						<label className="min-w-0 space-y-1">
							<span className="text-xs font-medium text-muted-foreground">
								Amount per number
							</span>
							<input
								className="input-premium h-10 min-w-0"
								min={limits?.minBet ?? 1}
								onChange={(event) => setAmount(event.target.value)}
								required
								type="number"
								value={amount}
							/>
						</label>
						<Button
							className="h-10 shrink-0 px-4"
							disabled={submitDisabled}
							type="submit"
						>
							{placeManyBets.isPending ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<Plus className="size-4" />
							)}
							<span>Place</span>
						</Button>
					</div>

					<div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
						{[100, 500, 1000, 5000].map((quickAmount) => (
							<button
								className={[
									"inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-xs font-semibold transition",
									amount === String(quickAmount)
										? "border-emerald-300 bg-emerald-400 text-slate-950"
										: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
								].join(" ")}
								key={quickAmount}
								onClick={() => setAmount(String(quickAmount))}
								type="button"
							>
								{formatAmount(quickAmount)}
							</button>
						))}
					</div>

					<details>
						<summary className="flex cursor-pointer list-none items-center justify-between gap-3">
							<div className="min-w-0">
								<div className="section-eyebrow">Bet slip</div>
								<div className="mt-1 flex items-center gap-2">
									<span className="type-title-sm numeric font-semibold">
										{formatAmount(totalStake)}
									</span>
									<span className="text-xs text-muted-foreground">
										{selectedNumbers.length} number{selectedNumbers.length === 1 ? "" : "s"}
									</span>
								</div>
							</div>
							<span className="text-xs font-semibold text-emerald-200">
								Details
							</span>
						</summary>
						<div className="mt-3 border-t border-white/10 pt-3">
							<div className="space-y-3">
								<SelectedNumbers
									numbers={selectedNumbers}
									onRemove={removeNumber}
								/>
								<div className="grid grid-cols-2 gap-2">
									<div className="metric-tile">
										<div className="text-xs text-muted-foreground">Numbers</div>
										<div className="type-title-sm numeric mt-1 font-semibold">
											{selectedNumbers.length}
										</div>
									</div>
									<div className="metric-tile">
										<div className="text-xs text-muted-foreground">Total stake</div>
										<div className="type-title-sm numeric mt-1 font-semibold">
											{formatAmount(totalStake)}
										</div>
									</div>
								</div>
								{feedback || placeManyBets.error ? (
									<div
										className={`rounded-lg border px-3 py-2 text-sm ${
											placeManyBets.error
												? "border-destructive/30 bg-destructive/10 text-destructive"
												: "bg-muted/40 text-muted-foreground"
										}`}
									>
										{placeManyBets.error
											? getErrorMessage(placeManyBets.error)
											: feedback}
									</div>
								) : null}
								{slipWarning ? (
									<div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
										{slipWarning}
									</div>
								) : null}
							</div>
						</div>
					</details>
				</div>
			</section>
		</form>
	);
}
