import { Loader2, Undo2 } from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action";
import type { Bet, Draw } from "@/entities/operations/types";
import { BetMetric } from "./bet-metric";
import { DrawContext } from "./draw-context";
import { StatusBadge } from "./status-badge";
import {
	formatAmount,
	formatDateTime,
	getErrorMessage,
} from "../utils/bet-formatters";

export function BetHistory({
	betRows,
	cancelBet,
	drawsById,
	error,
	isCanceling,
	isError,
	isLoading,
}: {
	betRows: Bet[];
	cancelBet: (betId: string) => void;
	drawsById: Map<string, Draw>;
	error: unknown;
	isCanceling: boolean;
	isError: boolean;
	isLoading: boolean;
}) {
	return (
		<section className="premium-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<div className="text-sm font-semibold">Bet history</div>
				<div className="text-xs text-muted-foreground">
					{formatAmount(betRows.length)} tickets
				</div>
			</div>
			{isLoading ? (
				<div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>Loading bets</span>
				</div>
			) : isError ? (
				<div className="px-4 py-4 text-sm text-destructive">
					{getErrorMessage(error)}
				</div>
			) : betRows.length === 0 ? (
				<div className="px-4 py-8 text-center text-sm text-muted-foreground">
					No bets match this filter.
				</div>
			) : (
				<div className="grid gap-3 p-3 sm:p-4">
					{betRows.map((bet) => (
						<div
							className="rounded-lg border border-white/10 bg-white/6 p-4 transition-colors hover:border-emerald-300/35 hover:bg-white/8"
							key={bet.id}
						>
							<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.58fr)_auto] lg:items-center">
								<div className="min-w-0">
									<DrawContext
										draw={drawsById.get(bet.drawId)}
										fallbackId={bet.drawId}
									/>
								</div>
								<div className="grid grid-cols-3 gap-2 text-sm">
									<BetMetric label="Number" value={bet.number} />
									<BetMetric label="Stake" value={formatAmount(bet.amount)} />
									<BetMetric label="Payout" value={formatAmount(bet.payout)} />
								</div>
								<div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
									<StatusBadge status={bet.status} />
									<ConfirmActionButton
										className="w-full sm:w-auto"
										confirmLabel="Cancel bet"
										description={
											<span>
												Cancel bet #{bet.number} for{" "}
												<span className="font-medium text-foreground">
													{formatAmount(bet.amount)}
												</span>
												. Your stake will be refunded if the draw is still open.
											</span>
										}
										disabled={bet.status !== "pending" || isCanceling}
										isBusy={isCanceling}
										onConfirm={() => cancelBet(bet.id)}
										size="sm"
										title="Confirm bet cancellation"
										variant="outline"
									>
										{isCanceling ? (
											<Loader2 className="size-4 animate-spin" />
										) : (
											<Undo2 className="size-4" />
										)}
										<span>Cancel</span>
									</ConfirmActionButton>
								</div>
							</div>
							<div className="mt-3 text-sm text-muted-foreground">
								Placed {formatDateTime(bet.createdAt)}
							</div>
						</div>
					))}
				</div>
			)}
		</section>
	);
}
