import {
	AlertTriangle,
	Gauge,
	type LucideIcon,
	Loader2,
	RefreshCcw,
	Save,
	ShieldCheck,
	Ticket,
	WalletCards,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	BetLimitConfig,
	BetLimitUpdateInput,
	BetNumberLimitUpdateInput,
	CurrentAdminProfile,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

function PerNumberForm({ canManage }: { canManage: boolean }) {
	const { showToast } = useToast();
	const [number, setNumber] = useState("");
	const [form, setForm] = useState<BetNumberLimitUpdateInput>({
		maxBet: undefined,
		perNumberCap: undefined,
	});
	const [loading, setLoading] = useState(false);

	const fetch = async () => {
		if (!number) return;
		setLoading(true);
		try {
			const data = await operationsApi.getNumberLimit(number);
			setForm({ maxBet: data.maxBet ?? undefined, perNumberCap: data.perNumberCap ?? undefined });
		} catch (err) {
			showToast({ title: "Fetch failed", message: String(err), tone: "error" });
		} finally {
			setLoading(false);
		}
	};

	const save = async () => {
		if (!number) return;
		setLoading(true);
		try {
			await operationsApi.updateNumberLimit(number, form);
			showToast({ title: "Saved", message: `${number} limits updated`, tone: "success" });
		} catch (err) {
			showToast({ title: "Save failed", message: String(err), tone: "error" });
		} finally {
			setLoading(false);
		}
	};

	return (
		<form className="ops-card overflow-hidden p-4">
			<div className="flex gap-2">
				<input
					className="ops-input"
					placeholder="Enter two-digit number"
					value={number}
					onChange={(e) => setNumber(e.target.value)}
				/>
				<button type="button" onClick={fetch} className="ops-button" disabled={loading}>
					{loading ? "…" : "Fetch"}
				</button>
			</div>
			<div className="grid gap-3 mt-3 grid-cols-2">
				<label className="space-y-2">
					<div className="text-sm font-medium">Per-number cap</div>
					<input
						className="ops-input"
						type="number"
						value={form.perNumberCap ?? ""}
						onChange={(e) => setForm((s) => ({ ...s, perNumberCap: e.target.value ? Number(e.target.value) : undefined }))}
					/>
				</label>
				<label className="space-y-2">
					<div className="text-sm font-medium">One-time max</div>
					<input
						className="ops-input"
						type="number"
						value={form.maxBet ?? ""}
						onChange={(e) => setForm((s) => ({ ...s, maxBet: e.target.value ? Number(e.target.value) : undefined }))}
					/>
				</label>
			</div>
			<div className="flex justify-end mt-3">
				<Button disabled={!canManage || loading} type="button" onClick={save}>
					<Save className="size-4" />
					<span>Save number limits</span>
				</Button>
			</div>
		</form>
	);
}

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const formatDateTime = (value: string | null) =>
	value
		? new Intl.DateTimeFormat("en", {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(new Date(value))
		: "Using default values";

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

function LimitMetric({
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

function SummaryStrip({ limit }: { limit: BetLimitConfig }) {
	const payoutCeiling = limit.maxBet * limit.defaultOdds;
	const capMultiple = Math.max(1, Math.floor(limit.perNumberCap / limit.maxBet));

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Bet guardrails</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(limit.maxBet)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Maximum stake per ticket, number exposure cap, and default payout odds for new 2D bets.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Min</div>
							<div className="ops-value mt-1">{formatAmount(limit.minBet)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Odds</div>
							<div className="ops-value mt-1">{limit.defaultOdds}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Cap slots</div>
							<div className="ops-value mt-1">{capMultiple}</div>
						</div>
					</div>
				</div>
			</div>
			<div className="rounded-sm border border-emerald-300/20 bg-emerald-300/8 p-4">
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<ShieldCheck className="size-5 text-emerald-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">New bets apply immediately</div>
						<div className="mt-1 text-xs text-muted-foreground">
							One max bet can create up to {formatAmount(payoutCeiling)} payout exposure at current odds.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function BetLimitForm({
	canManage,
	initialValue,
}: {
	canManage: boolean;
	initialValue: BetLimitConfig;
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [form, setForm] = useState<BetLimitUpdateInput>({
		defaultOdds: initialValue.defaultOdds,
		maxBet: initialValue.maxBet,
		minBet: initialValue.minBet,
		perNumberCap: initialValue.perNumberCap,
	});

	useEffect(() => {
		setForm({
			defaultOdds: initialValue.defaultOdds,
			maxBet: initialValue.maxBet,
			minBet: initialValue.minBet,
			perNumberCap: initialValue.perNumberCap,
		});
	}, [
		initialValue.defaultOdds,
		initialValue.maxBet,
		initialValue.minBet,
		initialValue.perNumberCap,
	]);

	const updateLimit = useMutation({
		mutationFn: operationsApi.updateBetLimit,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.betLimits() });
			showToast({
				message: `Min ${formatAmount(form.minBet)}, max ${formatAmount(form.maxBet)}.`,
				title: "Bet limits saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Bet limits failed",
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		updateLimit.mutate(form);
	};

	const onNumberChange =
		(field: keyof BetLimitUpdateInput) =>
		(event: ChangeEvent<HTMLInputElement>) => {
			const value = Number(event.target.value);
			setForm((current) => ({
				...current,
				[field]: Number.isFinite(value) ? value : 0,
			}));
		};

	const hasInvalidRange = form.maxBet < form.minBet;
	const projectedMaxPayout = form.maxBet * form.defaultOdds;

	return (
		<form className="ops-card overflow-hidden" onSubmit={submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="ops-eyebrow">Control desk</div>
					<h2 className="text-sm font-semibold">Active bet limits</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						Update these guardrails only after reviewing current exposure and business rules.
					</p>
				</div>
				<div className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground">
					Projected max payout{" "}
					<span className="font-semibold text-foreground">
						{formatAmount(projectedMaxPayout)}
					</span>
				</div>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
				<label className="space-y-2">
					<span className="text-sm font-medium">Minimum bet</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={1}
						onChange={onNumberChange("minBet")}
						required
						type="number"
						value={form.minBet}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Maximum bet</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={form.minBet}
						onChange={onNumberChange("maxBet")}
						required
						type="number"
						value={form.maxBet}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Per-number cap</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={1}
						onChange={onNumberChange("perNumberCap")}
						required
						type="number"
						value={form.perNumberCap}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Default odds</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={1}
						onChange={onNumberChange("defaultOdds")}
						required
						type="number"
						value={form.defaultOdds}
					/>
				</label>
			</div>

			{hasInvalidRange ? (
				<div className="border-t border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
					Maximum bet must be greater than or equal to minimum bet.
				</div>
			) : null}

			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{canManage
						? "Changes apply to new bets immediately."
						: "Viewing only. Admin role is required to update limits."}
				</div>
				<Button
					disabled={!canManage || updateLimit.isPending || hasInvalidRange}
					type="submit"
				>
					{updateLimit.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Save className="size-4" />
					)}
					<span>Save limits</span>
				</Button>
			</div>

			{updateLimit.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(updateLimit.error)}
				</div>
			) : null}
		</form>
	);
}

export function BetLimitsPage() {
	const queryClient = useQueryClient();
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canManage = profile?.role === "admin";
	const betLimit = useQuery({
		queryFn: operationsApi.getBetLimit,
		queryKey: queryKeys.betLimits(),
	});

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Controls</div>
						<h2 className="ops-title mt-1 font-semibold">Bet limits</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Control stake boundaries, number exposure, and payout defaults for new 2D bets.
						</p>
					</div>
					<Button
						onClick={() =>
							void queryClient.invalidateQueries({
								queryKey: queryKeys.betLimits(),
							})
						}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>

				{betLimit.data ? <SummaryStrip limit={betLimit.data} /> : null}
			</section>

			{betLimit.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(betLimit.error)}
				</div>
			) : null}

			{betLimit.isPending ? (
				<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>Loading bet limits</span>
				</div>
			) : null}

			{betLimit.data ? (
				<>
					<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
						<LimitMetric
							detail="Smallest accepted stake"
							icon={Ticket}
							label="Minimum bet"
							value={formatAmount(betLimit.data.minBet)}
						/>
						<LimitMetric
							detail="Largest single ticket"
							icon={Gauge}
							label="Maximum bet"
							tone="warning"
							value={formatAmount(betLimit.data.maxBet)}
						/>
						<LimitMetric
							detail="Pending stake per number"
							icon={ShieldCheck}
							label="Per-number cap"
							tone="success"
							value={formatAmount(betLimit.data.perNumberCap)}
						/>
						<LimitMetric
							detail="Default payout multiplier"
							icon={WalletCards}
							label="Default odds"
							tone="warning"
							value={formatAmount(betLimit.data.defaultOdds)}
						/>
					</div>

					<div className="rounded-sm border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
						<div className="flex items-start gap-2">
							<AlertTriangle className="mt-0.5 size-4 shrink-0" />
							<div>
								Last updated: {formatDateTime(betLimit.data.updatedAt)}. Existing bets keep their original amount and odds.
							</div>
						</div>
					</div>

					<BetLimitForm canManage={canManage} initialValue={betLimit.data} />
					<div className="mt-4">
						<PerNumberForm canManage={canManage} />
					</div>
				</>
			) : null}
		</div>
	);
}
