import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { LedgerEntry } from "@/entities/operations/types";
import { formatAmount, formatDateTime } from "../utils/user-formatters";

export function LedgerRows({ rows }: { rows: LedgerEntry[] }) {
	if (rows.length === 0) {
		return (
			<div className="text-sm text-muted-foreground">No ledger entries found.</div>
		);
	}

	return (
		<div className="space-y-2">
			{rows.map((entry) => {
				const positive = entry.amount >= 0;
				const Icon = positive ? ArrowUpRight : ArrowDownRight;

				return (
					<div
						className="flex items-center justify-between gap-4 border-b pb-2 last:border-b-0 last:pb-0"
						key={entry.id}
					>
						<div className="flex items-center gap-3">
							<div className="flex size-7 items-center justify-center rounded-sm bg-muted">
								<Icon className="size-4" />
							</div>
							<div>
								<div className="font-medium">{entry.type}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									{formatDateTime(entry.createdAt)}
								</div>
							</div>
						</div>
						<div className="text-right">
							<div className="font-medium">{formatAmount(entry.amount)}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								Balance {formatAmount(entry.balanceAfter)}
							</div>
						</div>
					</div>
				);
			})}
		</div>
	);
}
