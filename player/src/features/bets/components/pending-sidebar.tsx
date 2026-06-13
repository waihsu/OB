import type { Bet, Draw } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount } from "../utils/bet-formatters";

export function PendingSidebar({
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
