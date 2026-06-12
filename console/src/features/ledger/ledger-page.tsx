import {
	ArrowDownRight,
	ArrowUpRight,
	Download,
	type LucideIcon,
	Loader2,
	ReceiptText,
	RefreshCcw,
	Search,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type { LedgerEntry, LedgerFilters } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { downloadCsv } from "@/shared/export/csv";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const formatSignedAmount = (value: number) =>
	`${value > 0 ? "+" : ""}${formatAmount(value)}`;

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

function LedgerMetricCard({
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
	credits,
	debits,
	rows,
}: {
	credits: number;
	debits: number;
	rows: number;
}) {
	const net = credits + debits;
	const positive = net >= 0;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Ledger delta</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatSignedAmount(net)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Net movement across the current ledger view. Use this page to trace every wallet balance change.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Entries</div>
							<div className="ops-value mt-1">{rows}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Credits</div>
							<div className="ops-value mt-1">{formatAmount(credits)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Debits</div>
							<div className="ops-value mt-1">{formatAmount(debits)}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					positive
						? "border-emerald-300/20 bg-emerald-300/8"
						: "border-rose-300/20 bg-rose-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{positive ? (
							<ArrowUpRight className="size-5 text-emerald-200" />
						) : (
							<ArrowDownRight className="size-5 text-rose-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{positive ? "Positive visible movement" : "Negative visible movement"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							Amounts here reflect the current page/filter, not the whole database.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function LedgerFiltersForm({
	filters,
	onChange,
}: {
	filters: LedgerFilters;
	onChange: (filters: LedgerFilters) => void;
}) {
	const [userId, setUserId] = useState(filters.userId ?? "");

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({ userId: userId || undefined });
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_auto]">
				<input
					className="ops-input"
					onChange={(event) => setUserId(event.target.value)}
					placeholder="Filter by user id"
					value={userId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}

function LedgerTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: LedgerEntry[];
}) {
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading ledger</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				No ledger entries found.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Ledger entries</h2>
				<div className="text-xs text-muted-foreground">
					{rows.length} visible
				</div>
			</div>
			<div className="overflow-x-auto">
				<table className="table-sticky w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">Type</th>
							<th className="px-4 py-3 font-medium">Amount</th>
							<th className="px-4 py-3 font-medium">Balance</th>
							<th className="px-4 py-3 font-medium">User</th>
							<th className="px-4 py-3 font-medium">Reference</th>
							<th className="px-4 py-3 font-medium">Created</th>
							<th className="px-4 py-3 font-medium">Note</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((entry) => {
							const positive = entry.amount >= 0;
							const Icon = positive ? ArrowUpRight : ArrowDownRight;

							return (
								<tr
									className="border-t border-white/8 align-top transition-colors hover:bg-white/[0.03]"
									key={entry.id}
								>
									<td className="px-4 py-4">
										<div className="flex items-center gap-2">
											<div
												className={`flex size-7 items-center justify-center rounded-sm border ${
													positive
														? "border-emerald-300/25 bg-emerald-300/10 text-emerald-200"
														: "border-rose-300/25 bg-rose-300/10 text-rose-200"
												}`}
											>
												<Icon className="size-4" />
											</div>
											<span className="font-semibold">{entry.type}</span>
										</div>
									</td>
									<td
										className={`ops-value px-4 py-4 text-base ${
											positive ? "text-emerald-100" : "text-rose-100"
										}`}
									>
										{formatSignedAmount(entry.amount)}
									</td>
									<td className="ops-value px-4 py-4 text-base">
										{formatAmount(entry.balanceAfter)}
									</td>
									<td className="px-4 py-4">
										<div className="max-w-72 truncate text-sky-200/90">
											{entry.userId}
										</div>
										{entry.createdByUserId ? (
											<div className="mt-1 max-w-72 truncate text-xs text-muted-foreground">
												by {entry.createdByUserId}
											</div>
										) : null}
									</td>
									<td className="px-4 py-4">
										<div className="font-medium">{entry.referenceType}</div>
										<div className="mt-1 max-w-96 truncate text-xs text-muted-foreground">
											{entry.referenceId}
										</div>
									</td>
									<td className="min-w-[150px] px-4 py-4 text-muted-foreground">
										{formatDateTime(entry.createdAt)}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{entry.note ?? "-"}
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

export function LedgerPage() {
	const queryClient = useQueryClient();
	const [filters, setFilters] = useState<LedgerFilters>({});
	const [page, setPage] = useState(0);
	const pagedFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
		}),
		[filters, page],
	);
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(pagedFilters),
		queryKey: queryKeys.ledger(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(ledger.data), [ledger.data]);
	const hasNext = hasNextPage(ledger.data);
	const totals = useMemo(() => {
		return {
			credits: rows
				.filter((entry) => entry.amount > 0)
				.reduce((total, entry) => total + entry.amount, 0),
			debits: rows
				.filter((entry) => entry.amount < 0)
				.reduce((total, entry) => total + entry.amount, 0),
			rows: rows.length,
		};
	}, [rows]);
	const exportLedger = () => {
		downloadCsv(
			"ledger.csv",
			[
				"id",
				"userId",
				"type",
				"amount",
				"balanceAfter",
				"referenceType",
				"referenceId",
				"createdByUserId",
				"createdAt",
				"note",
			],
			rows.map((entry) => [
				entry.id,
				entry.userId,
				entry.type,
				entry.amount,
				entry.balanceAfter,
				entry.referenceType,
				entry.referenceId,
				entry.createdByUserId,
				entry.createdAt,
				entry.note,
			]),
		);
	};

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Financial integrity</div>
						<h2 className="ops-title mt-1 font-semibold">Ledger</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Review wallet movements across bets, settlements, adjustments, and requests.
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button
							onClick={() =>
								void queryClient.invalidateQueries({ queryKey: queryKeys.ledger() })
							}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
						<Button
							disabled={rows.length === 0}
							onClick={exportLedger}
							type="button"
							variant="outline"
						>
							<Download className="size-4" />
							<span>Export CSV</span>
						</Button>
					</div>
				</div>
				<SummaryStrip
					credits={totals.credits}
					debits={totals.debits}
					rows={totals.rows}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-3">
					<LedgerMetricCard
						detail="Current page"
						icon={ReceiptText}
						label="Entries"
						value={String(totals.rows)}
					/>
					<LedgerMetricCard
						detail="Wallet increases"
						icon={ArrowUpRight}
						label="Credits"
						tone="success"
						value={formatAmount(totals.credits)}
					/>
					<LedgerMetricCard
						detail="Wallet decreases"
						icon={ArrowDownRight}
						label="Debits"
						tone={totals.debits < 0 ? "danger" : "neutral"}
						value={formatAmount(totals.debits)}
					/>
				</div>
			</section>

			<LedgerFiltersForm
				filters={filters}
				onChange={(nextFilters) => {
					setPage(0);
					setFilters(nextFilters);
				}}
			/>

			{ledger.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(ledger.error)}
				</div>
			) : null}

			<LedgerTable isLoading={ledger.isPending} rows={rows} />
			<PaginationControls
				hasNext={hasNext}
				isLoading={ledger.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
