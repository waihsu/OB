import { ChevronLeft, ChevronRight, Loader2, Undo2 } from "lucide-react";
import { ConfirmActionButton } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type { Bet, Draw } from "@/entities/operations/types";
import { DrawContext } from "./draw-context";
import { StatusBadge } from "./status-badge";
import {
	formatAmount,
	formatDateTime,
	getResultTime,
	getErrorMessage,
} from "../utils/bet-formatters";

function ReceiptDetail({
	bet,
	draw,
}: {
	bet: Bet;
	draw?: Draw;
}) {
	const settledAt =
		draw?.settledAt ??
		(["won", "lost", "cancelled"].includes(bet.status) ? bet.updatedAt : null);

	const items = [
		{ label: "Accepted", value: formatDateTime(bet.createdAt) },
		{ label: "Closes", value: draw ? formatDateTime(draw.closeAt) : "--" },
		{ label: "Result", value: draw ? formatDateTime(getResultTime(draw)) : "--" },
		{
			label: settledAt ? "Settled" : "Status",
			value: settledAt ? formatDateTime(settledAt) : "Pending confirmation",
		},
	];

	return (
		<div className="mt-2 border-t border-white/8 pt-2">
			<div className="grid gap-x-3 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
				{items.map((item) => (
					<div className="min-w-0" key={item.label}>
						<div className="text-muted-foreground">{item.label}</div>
						<div className="mt-0.5 truncate font-medium text-foreground">
							{item.value}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

export function BetHistory({
	betRows,
	cancelBet,
	drawsById,
	error,
	hasNextPage,
	isCanceling,
	isError,
	isLoading,
	onPageChange,
	page,
	pageSize,
}: {
	betRows: Bet[];
	cancelBet: (betId: string) => void;
	drawsById: Map<string, Draw>;
	error: unknown;
	hasNextPage: boolean;
	isCanceling: boolean;
	isError: boolean;
	isLoading: boolean;
	onPageChange: (page: number) => void;
	page: number;
	pageSize: number;
}) {
	const start = page * pageSize + 1;
	const end = start + betRows.length - 1;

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
				<>
					<div className="grid gap-2 p-2 sm:p-3">
						{betRows.map((bet) => {
							const draw = drawsById.get(bet.drawId);

							return (
								<div
									className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 transition-colors hover:border-emerald-300/30 hover:bg-white/7"
									key={bet.id}
								>
									<div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
										<div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
											<DrawContext
												draw={draw}
												fallbackId={bet.drawId}
												showStatus={false}
											/>
											<div className="grid grid-cols-4 gap-2 text-xs sm:min-w-80">
												<div>
													<div className="text-muted-foreground">Number</div>
													<div className="numeric mt-0.5 font-semibold text-foreground">
														{bet.number}
													</div>
												</div>
												<div>
													<div className="text-muted-foreground">Stake</div>
													<div className="numeric mt-0.5 font-semibold text-foreground">
														{formatAmount(bet.amount)}
													</div>
												</div>
												<div>
													<div className="text-muted-foreground">Odds</div>
													<div className="numeric mt-0.5 font-semibold text-foreground">
														{formatAmount(bet.odds)}
													</div>
												</div>
												<div>
													<div className="text-muted-foreground">Payout</div>
													<div className="numeric mt-0.5 font-semibold text-foreground">
														{formatAmount(bet.payout)}
													</div>
												</div>
											</div>
										</div>
										<div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
											<StatusBadge status={bet.status} />
											<ConfirmActionButton
												className="h-8 px-2.5"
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
									<ReceiptDetail bet={bet} draw={draw} />
								</div>
							);
						})}
					</div>
					<div className="flex flex-col gap-3 border-t border-white/10 px-3 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
						<div>
							Showing {start}-{end}
						</div>
						<div className="flex items-center gap-2">
							<Button
								disabled={page === 0 || isLoading}
								onClick={() => onPageChange(Math.max(0, page - 1))}
								size="sm"
								type="button"
								variant="outline"
							>
								<ChevronLeft className="size-4" />
								<span>Prev</span>
							</Button>
							<div className="min-w-16 text-center">Page {page + 1}</div>
							<Button
								disabled={!hasNextPage || isLoading}
								onClick={() => onPageChange(page + 1)}
								size="sm"
								type="button"
								variant="outline"
							>
								<span>Next</span>
								<ChevronRight className="size-4" />
							</Button>
						</div>
					</div>
				</>
			)}
		</section>
	);
}
