import {
	ChevronLeft,
	ChevronRight,
	Clock3,
	Loader2,
	ReceiptText,
	Undo2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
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
	const { i18n, t } = useTranslation();
	const settledAt =
		draw?.settledAt ??
		(["won", "lost", "cancelled"].includes(bet.status) ? bet.updatedAt : null);

	const items = [
		{ label: t("bets.history.accepted"), value: formatDateTime(bet.createdAt, i18n.resolvedLanguage ?? i18n.language) },
		{ label: t("bets.history.closes"), value: draw ? formatDateTime(draw.closeAt, i18n.resolvedLanguage ?? i18n.language) : "--" },
		{ label: t("bets.history.result"), value: draw ? formatDateTime(getResultTime(draw), i18n.resolvedLanguage ?? i18n.language) : "--" },
		{
			label: settledAt ? t("bets.history.settled") : t("bets.history.status"),
			value: settledAt ? formatDateTime(settledAt, i18n.resolvedLanguage ?? i18n.language) : t("bets.history.pendingConfirmation"),
		},
	];

	return (
		<div className="receipt-detail bet-history-meta-line">
			{items.map((item) => (
				<div className="bet-history-meta-item" key={item.label}>
					<span>{item.label}</span>
					<strong>{item.value}</strong>
				</div>
			))}
		</div>
	);
}

const getOutcomeKey = (status: Bet["status"]) => {
	switch (status) {
		case "won":
			return "paidOut";
		case "lost":
			return "noReturn";
		case "cancelled":
			return "refunded";
		case "pending":
			return "potentialReturn";
	}
};

const getOutcomeAmount = (bet: Bet) => {
	switch (bet.status) {
		case "won":
		case "pending":
			return bet.payout;
		case "cancelled":
			return bet.payout > 0 ? bet.payout : bet.amount;
		case "lost":
			return 0;
	}
};

export function BetHistory({
	betRows,
	cancelBet,
	cancellationFeePercent,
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
	cancellationFeePercent?: number;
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
	const { i18n, t } = useTranslation();
	const start = page * pageSize + 1;
	const end = start + betRows.length - 1;

	return (
		<section className="premium-card overflow-hidden">
			<div className="bet-history-header">
				<div className="text-sm font-semibold">{t("bets.history.betHistory")}</div>
				<div className="text-xs text-muted-foreground">
					{t("bets.history.tickets", { count: betRows.length })}
				</div>
			</div>
			{isLoading ? (
				<div className="bet-history-state">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("bets.history.loading")}</span>
				</div>
			) : isError ? (
				<div className="bet-history-state text-destructive">
					{getErrorMessage(error)}
				</div>
			) : betRows.length === 0 ? (
				<div className="bet-history-empty">
					<ReceiptText className="size-6" />
					<div>
						<div className="font-semibold text-foreground">
							{t("bets.history.noMatchesTitle")}
						</div>
						<p>{t("bets.history.noMatches")}</p>
					</div>
				</div>
			) : (
				<>
					<div className="grid gap-2 p-2 sm:p-3">
						{betRows.map((bet) => {
							const draw = drawsById.get(bet.drawId);
							const outcomeKey = getOutcomeKey(bet.status);
							const outcomeAmount = getOutcomeAmount(bet);

							return (
								<div
									className={`bet-history-row bet-history-row-${bet.status}`}
									key={bet.id}
								>
									<div className="bet-history-main">
										<div className="bet-history-row-top">
											<div className="bet-ticket-number-card">
												<div className="bet-ticket-number-label">
													{t("bets.history.number")}
												</div>
												<div className="bet-ticket-number numeric">
													{bet.number}
												</div>
											</div>
											<div className="bet-ticket-market">
												<DrawContext
													draw={draw}
													fallbackId={bet.drawId}
													showStatus={false}
												/>
											</div>
											<div className="bet-history-values">
												<div>
													<div className="text-muted-foreground">
														{t("bets.history.stake")}
													</div>
													<div className="numeric mt-0.5 font-semibold text-foreground">
														{formatAmount(bet.amount)}
													</div>
												</div>
												<div>
													<div className="text-muted-foreground">
														{t("bets.history.odds")}
													</div>
													<div className="numeric mt-0.5 font-semibold text-foreground">
														{formatAmount(bet.odds)}
													</div>
												</div>
												<div>
													<div className="text-muted-foreground">
														{t(`bets.history.${outcomeKey}`)}
													</div>
													<div
														className={`numeric mt-0.5 font-semibold ${
															bet.status === "won"
																? "text-emerald-200"
																: bet.status === "lost" || bet.status === "cancelled"
																	? "text-muted-foreground"
																	: "text-foreground"
														}`}
													>
														{formatAmount(outcomeAmount)}
													</div>
												</div>
												<div>
													<div className="text-muted-foreground">
														{t("bets.history.accepted")}
													</div>
													<div className="mt-0.5 flex items-center gap-1.5 truncate font-semibold text-foreground">
														<Clock3 className="size-3.5 shrink-0 text-muted-foreground" />
														<span className="truncate">
										{formatDateTime(bet.createdAt, i18n.resolvedLanguage ?? i18n.language)}
														</span>
													</div>
												</div>
											</div>
											<div className="bet-history-actions">
												<StatusBadge status={bet.status} />
												<ConfirmActionButton
													className="h-8 px-2.5"
													confirmLabel={t("bets.history.cancelBet")}
													description={
														t("bets.history.cancelDescription", {
															amount: formatAmount(bet.amount),
											fee: formatAmount(Math.floor(bet.amount * (cancellationFeePercent ?? 0) / 100)),
											feePercent: cancellationFeePercent ?? 0,
															number: bet.number,
											refund: formatAmount(bet.amount - Math.floor(bet.amount * (cancellationFeePercent ?? 0) / 100)),
														})
													}
									disabled={bet.status !== "pending" || isCanceling || cancellationFeePercent === undefined}
													isBusy={isCanceling}
													onConfirm={() => cancelBet(bet.id)}
													size="sm"
													title={t("bets.history.cancelTitle")}
													variant="outline"
												>
													{isCanceling ? (
														<Loader2 className="size-4 animate-spin" />
													) : (
														<Undo2 className="size-4" />
													)}
													<span>{t("bets.history.cancel")}</span>
												</ConfirmActionButton>
											</div>
										</div>
									</div>
									<ReceiptDetail bet={bet} draw={draw} />
								</div>
							);
						})}
					</div>
					<div className="bet-history-footer sm:flex-row sm:items-center sm:justify-between">
						<div>
							{t("bets.history.showing", { end, start })}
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
								<span>{t("bets.history.prev")}</span>
							</Button>
							<div className="min-w-16 text-center">
								{t("bets.history.page", { page: page + 1 })}
							</div>
							<Button
								disabled={!hasNextPage || isLoading}
								onClick={() => onPageChange(page + 1)}
								size="sm"
								type="button"
								variant="outline"
							>
								<span>{t("bets.history.next")}</span>
								<ChevronRight className="size-4" />
							</Button>
						</div>
					</div>
				</>
			)}
		</section>
	);
}
