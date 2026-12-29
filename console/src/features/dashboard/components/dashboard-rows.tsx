import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { AuditLog, Bet, Draw, LedgerEntry } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatTime } from "../utils/dashboard-formatters";
import { displayDrawStatus } from "../utils/draw-state";

export function DrawRows({ rows }: { rows: Draw[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No draws yet.</div>;
	}

	const visibleRows = rows.slice(0, 6);

	return (
		<div>
			<div className="space-y-2 sm:hidden">
				{visibleRows.map((draw) => (
					<div
						className="rounded-sm border border-white/8 bg-white/[0.035] px-3 py-2.5"
						key={draw.id}
					>
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<div className="truncate font-semibold">{draw.name}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									Close {formatTime(draw.closeAt)}
								</div>
							</div>
							<StatusBadge status={displayDrawStatus(draw)} />
						</div>
						<div className="mt-2 flex items-center justify-between border-t border-white/8 pt-2 text-xs">
							<span className="text-muted-foreground">Result</span>
							<span className="font-semibold">{draw.result ?? "-"}</span>
						</div>
					</div>
				))}
			</div>

			<div className="hidden overflow-x-auto sm:block">
				<table className="table-sticky w-full min-w-[520px] text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="py-2 pr-4 font-medium sticky-col">Draw</th>
							<th className="py-2 pr-4 font-medium">Status</th>
							<th className="py-2 pr-4 font-medium">Close</th>
							<th className="py-2 font-medium">Result</th>
						</tr>
					</thead>
					<tbody>
						{visibleRows.map((draw) => (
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
		</div>
	);
}

export function BetRows({ rows }: { rows: Bet[] }) {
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

export function LedgerRows({ rows }: { rows: LedgerEntry[] }) {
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

export function AuditRows({ rows }: { rows: AuditLog[] }) {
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
