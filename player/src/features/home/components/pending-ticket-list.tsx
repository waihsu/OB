import type { Bet, Draw } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime } from "../utils/home-formatters";

export function PendingTicketList({
	drawsById,
	rows,
}: {
	drawsById: Map<string, Draw>;
	rows: Bet[];
}) {
	if (rows.length === 0) {
		return (
			<div className="premium-panel p-4 text-sm text-muted-foreground">
				No pending tickets right now.
			</div>
		);
	}

	return (
		<div className="grid gap-2">
			{rows.slice(0, 4).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<div className="activity-row p-3 transition-colors" key={bet.id}>
						<div className="flex items-center justify-between gap-3">
							<div className="min-w-0">
								<div className="truncate text-sm font-semibold">
									{draw?.name ?? "Draw unavailable"}
								</div>
								<div className="mt-1 text-xs text-muted-foreground">
									{draw ? formatDateTime(draw.closeAt) : "Waiting for draw"}
								</div>
							</div>
							<StatusBadge status={bet.status} />
						</div>

						<div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
							<span>
								Number <span className="numeric font-semibold text-foreground">{bet.number}</span>
							</span>
							<span className="h-1 w-1 rounded-full bg-white/20" />
							<span>
								Stake{" "}
								<span className="numeric font-semibold text-foreground">
									{formatAmount(bet.amount)}
								</span>
							</span>
						</div>
					</div>
				);
			})}
		</div>
	);
}
