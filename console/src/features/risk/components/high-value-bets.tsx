import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { Bet } from "@/entities/operations/types";
import { EmptySignal } from "./empty-signal";
import { formatAmount, formatDateTime } from "../utils/risk-formatters";

export function HighValueBets({ rows }: { rows: Bet[] }) {
	if (rows.length === 0) {
		return <EmptySignal>No high-value pending bets found.</EmptySignal>;
	}

	return (
		<div className="space-y-2">
			{rows.map((bet) => (
				<div
					className="rounded-sm border border-amber-300/20 bg-amber-300/8 px-3 py-3"
					key={bet.id}
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<div className="font-semibold">#{bet.number}</div>
								<span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20">
									pending
								</span>
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								User {bet.userId}
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								Draw {bet.drawId} / {formatDateTime(bet.createdAt)}
							</div>
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<div className="text-right">
								<div className="ops-value">{formatAmount(bet.amount)}</div>
								<div className="text-xs text-muted-foreground">stake</div>
							</div>
							<Button asChild size="sm" variant="outline">
								<Link search={{ userId: bet.userId }} to="/bets">
									Inspect
								</Link>
							</Button>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}
