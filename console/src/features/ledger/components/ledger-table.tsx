import { ArrowDownRight, ArrowUpRight, Loader2 } from "lucide-react";
import type { LedgerEntry } from "@/entities/operations/types";
import {
	formatAmount,
	formatDateTime,
	formatSignedAmount,
} from "../utils/ledger-formatters";

export function LedgerTable({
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
				<table className="table-sticky w-full min-w-[980px] text-left text-sm">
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
										<div className="max-w-72 truncate text-emerald-200">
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
