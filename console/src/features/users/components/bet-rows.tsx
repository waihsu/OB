import type { Bet } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime } from "../utils/user-formatters";

export function BetRows({ rows }: { rows: Bet[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No bets found.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.map((bet) => (
				<div
					className="flex items-center justify-between gap-4 border-b pb-2 last:border-b-0 last:pb-0"
					key={bet.id}
				>
					<div>
						<div className="font-medium">#{bet.number}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{bet.drawId} / {formatDateTime(bet.createdAt)}
						</div>
					</div>
					<div className="text-right">
						<div className="font-medium">{formatAmount(bet.amount)}</div>
						<div className="mt-1">
							<StatusBadge status={bet.status} />
						</div>
					</div>
				</div>
			))}
		</div>
	);
}
