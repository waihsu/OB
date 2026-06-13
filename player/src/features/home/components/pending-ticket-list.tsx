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
		<div className="grid gap-3">
			{rows.slice(0, 4).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<div className="ticket-card p-4 transition-colors" key={bet.id}>
						<div className="flex items-start justify-between gap-3">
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

						<div className="mt-3 grid grid-cols-2 gap-2">
							<div className="rounded-lg bg-slate-950/30 px-3 py-2">
								<div className="text-xs text-muted-foreground">Number</div>
								<div className="numeric mt-1 font-semibold">{bet.number}</div>
							</div>
							<div className="rounded-lg bg-slate-950/30 px-3 py-2">
								<div className="text-xs text-muted-foreground">Stake</div>
								<div className="numeric mt-1 font-semibold">
									{formatAmount(bet.amount)}
								</div>
							</div>
						</div>
					</div>
				);
			})}
		</div>
	);
}
