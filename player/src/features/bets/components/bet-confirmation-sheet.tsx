import { ArrowLeft, Clock3, X } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { formatAmount, formatDateTime } from "../utils/bet-formatters";

export function BetConfirmationSheet({
	amount,
	balance,
	closeAt,
	drawName,
	gameType,
	isBusy,
	numbers,

	odds,
	onClose,
	onConfirm,
	onRemove,
	open,
	reviewReady,
	total,
}: {
	amount: number;
	balance: number;
	closeAt: string;
	drawName: string;
	gameType: "two_d" | "three_d";
	isBusy: boolean;
	numbers: string[];
	odds: number | null;
	onClose: () => void;
	onConfirm: () => void;
	onRemove: (number: string) => void;
	open: boolean;
	reviewReady: boolean;
	total: number;
}) {
	const { i18n, t } = useTranslation();
	const numberListId = useId();
	const currency = (value: number | null) => <Amount value={value} unit={t("bets.confirmation.currency")} />;
	const actionFooter = (
		<div className="ob-bet-confirmation-actions">
			<div className="ob-bet-confirmation-after">
				<span>{t("bets.confirmation.balanceAfter")}</span>
				<strong>{currency(balance - total)}</strong>
			</div>
			<div className="ob-bet-confirmation-buttons">
			<Button disabled={isBusy} onClick={onClose} type="button" variant="outline">
				<ArrowLeft aria-hidden="true" />{t("bets.confirmation.edit")}
			</Button>
			<Button aria-busy={isBusy} disabled={isBusy || numbers.length === 0 || !reviewReady || odds === null} onClick={onConfirm} type="button">
				{isBusy ? t("bets.confirmation.submitting") : t("bets.confirmation.place", { amount: formatAmount(total) })}
			</Button>
			</div>
		</div>
	);

	return (
		<Sheet
			className="ob-bet-confirmation-sheet"
			closeLabel={t("bets.actions.close")}
			description={t("bets.confirmation.description")}
			footer={actionFooter}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) onClose();
			}}
			open={open}
			title={t("bets.confirmation.title")}
		>
			<div className="ob-bet-confirmation">
				<div className="ob-bet-confirmation-market">
					<span className="ob-bet-confirmation-game">{gameType === "three_d" ? "3D" : "2D"}</span>
					<div className="min-w-0 flex-1">
						<strong>{drawName}</strong>
						<span><Clock3 aria-hidden="true" />{t("bets.drawContext.closes", { time: formatDateTime(closeAt, i18n.resolvedLanguage ?? i18n.language) })}</span>
					</div>
				</div>

				<section aria-labelledby={numberListId} className="ob-bet-confirmation-numbers-section">
					<div className="ob-bet-confirmation-section-heading">
						<h3 id={numberListId}>{t("bets.confirmation.numbers", { count: numbers.length })}</h3>
						<span>{t("bets.confirmation.removeHint")}</span>
					</div>
					<ul className="ob-bet-confirmation-numbers">
						{numbers.map((number) => (
							<li key={number}>
								<span className="ob-bet-confirmation-ball numeric">{number}</span>
								<button
									aria-label={t("bets.confirmation.removeNumber", { number })}
									className="ob-bet-confirmation-remove"
									disabled={isBusy}
									onClick={() => onRemove(number)}
									type="button"
								>
									<X aria-hidden="true" />
								</button>
							</li>
						))}
					</ul>
				</section>

				<dl className="ob-bet-confirmation-details">
					<div>
						<dt>{t("bets.confirmation.amountPerNumber")}</dt>
						<dd>{currency(amount)}</dd>
					</div>
					<div>
						<dt>{t("bets.confirmation.odds")}</dt>
						<dd className="numeric">{odds === null ? t("bets.confirmation.unavailable") : `${odds}×`}</dd>
					</div>
					<div>
						<dt>{t("bets.confirmation.possibleWinPerNumber")}</dt>
						<dd>{currency(odds === null ? null : amount * odds)}</dd>
					</div>
				</dl>

				<div className="ob-bet-confirmation-totals">
					<div>
						<span>{t("bets.confirmation.currentBalance")}</span>
						<strong>{currency(balance)}</strong>
					</div>
					<div className="ob-bet-confirmation-total">
						<span>{t("bets.slip.totalStake")}</span>
						<strong>{currency(total)}</strong>
					</div>
				</div>

				<p className="ob-bet-confirmation-note">{t("bets.confirmation.serverNote")}</p>
				{!reviewReady || odds === null ? (
					<p className="ob-bet-confirmation-review-note">
						{!reviewReady ? t("bets.confirmation.reviewAgain") : t("bets.confirmation.oddsUnavailable")}
					</p>
				) : null}
			</div>
		</Sheet>
	);
}
