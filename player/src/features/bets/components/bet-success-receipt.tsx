import { Link } from "@tanstack/react-router";
import { CheckCircle2, TicketCheck, Wallet, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { BetPlacementReceipt } from "../types";
import { formatAmount } from "../utils/bet-formatters";

export function BetSuccessReceipt({
	onDismiss,
	receipt,
}: {
	onDismiss: () => void;
	receipt: BetPlacementReceipt;
}) {
	const { t } = useTranslation();
	const visibleNumbers = receipt.numbers.slice(0, 8);
	const hiddenNumbers = Math.max(0, receipt.numbers.length - visibleNumbers.length);

	return (
		<section aria-live="polite" className="bet-success-receipt">
			<div className="bet-success-receipt-head">
				<div className="bet-success-receipt-icon" aria-hidden="true">
					<CheckCircle2 className="size-5" />
				</div>
				<div className="min-w-0 flex-1">
					<div className="section-eyebrow">{t("bets.receipt.confirmed")}</div>
					<h2>{t("bets.receipt.title")}</h2>
					<p>{t("bets.receipt.description", { count: receipt.ticketCount })}</p>
				</div>
				<button
					aria-label={t("bets.actions.close")}
					className="bet-success-receipt-dismiss"
					onClick={onDismiss}
					type="button"
				>
					<X className="size-4" />
				</button>
			</div>

			<div className="bet-success-receipt-draw">
				<span>{receipt.drawGameType === "three_d" ? "3D" : "2D"}</span>
				<strong>{receipt.drawName}</strong>
			</div>

			<div className="bet-success-receipt-stats">
				<div>
					<TicketCheck className="size-4" aria-hidden="true" />
					<span>{t("bets.receipt.tickets")}</span>
					<strong className="numeric">{receipt.ticketCount}</strong>
				</div>
				<div>
					<Wallet className="size-4" aria-hidden="true" />
					<span>{t("bets.receipt.balance")}</span>
					<strong className="numeric">{formatAmount(receipt.balance)}</strong>
				</div>
			</div>

			<div className="bet-success-receipt-meta">
				<div>
					<span>{t("bets.receipt.stake")}</span>
					<strong className="numeric">{formatAmount(receipt.totalStake)}</strong>
				</div>
				<div className="min-w-0">
					<span>{t("bets.slip.numbers")}</span>
					<div className="bet-success-receipt-numbers">
						{visibleNumbers.map((number) => (
							<span className="numeric" key={number}>{number}</span>
						))}
						{hiddenNumbers > 0 ? <span>+{hiddenNumbers}</span> : null}
					</div>
				</div>
			</div>

			<Button asChild className="bet-success-receipt-action" variant="outline">
				<Link to="/bets">{t("bets.actions.viewTickets")}</Link>
			</Button>
		</section>
	);
}
