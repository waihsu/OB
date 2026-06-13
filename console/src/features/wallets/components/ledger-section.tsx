import { ArrowDownRight, ArrowUpRight, Loader2, Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { LedgerEntry, LedgerFilters } from "@/entities/operations/types";
import { formatAmount, formatDateTime } from "../utils/wallet-formatters";

export function LedgerFiltersForm({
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
		<form className="rounded-md border bg-card p-4" onSubmit={submit}>
			<div className="grid gap-3 md:grid-cols-[1fr_auto]">
				<input
					className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
					onChange={(event) => setUserId(event.target.value)}
					placeholder="Filter ledger by user id"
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
			<div className="border-b px-4 py-3">
				<h2 className="text-sm font-semibold">Ledger</h2>
			</div>
			<div className="overflow-x-auto">
				<table className="table-sticky w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">Type</th>
							<th className="px-4 py-3 font-medium">Amount</th>
							<th className="px-4 py-3 font-medium">Balance after</th>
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
								<tr className="border-t align-top" key={entry.id}>
									<td className="px-4 py-4">
										<div className="flex items-center gap-2">
											<Icon
												className={
													positive
														? "size-4 text-emerald-600"
														: "size-4 text-rose-600"
												}
											/>
											<span className="font-medium">{entry.type}</span>
										</div>
									</td>
									<td className="px-4 py-4">{formatAmount(entry.amount)}</td>
									<td className="px-4 py-4">
										{formatAmount(entry.balanceAfter)}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{entry.userId}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{entry.referenceType} / {entry.referenceId}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{formatDateTime(entry.createdAt)}
									</td>
									<td className="px-4 py-4">{entry.note ?? "-"}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</section>
	);
}
