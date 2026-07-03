import { motion, useReducedMotion } from "framer-motion";
import { ReceiptText } from "lucide-react";
import { useTranslation } from "react-i18next";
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
	const { t } = useTranslation();
	const reduceMotion = useReducedMotion();

	if (rows.length === 0) {
		return (
			<div className="rounded-lg border border-dashed border-white/15 bg-white/5 px-3 py-4 text-sm text-muted-foreground">
				<div className="flex items-center gap-3">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/7 text-emerald-200">
						<ReceiptText className="size-5" />
					</div>
					<div>
						<div className="font-semibold text-foreground">{t("bets.pending.noActive")}</div>
						<div className="mt-0.5 text-xs text-muted-foreground">
							{t("bets.pending.noActiveDescription")}
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-3">
			{rows.slice(0, 4).map((bet) => {
				const draw = drawsById.get(bet.drawId);

				return (
					<motion.div
						animate={{ opacity: 1, y: 0 }}
						className="premium-panel p-3"
						initial={reduceMotion ? false : { opacity: 0, y: 8 }}
						key={bet.id}
						transition={{ duration: 0.18 }}
					>
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="text-sm font-semibold">
									{draw?.name ?? t("bets.pending.drawUnavailable")}
								</div>
								<div className="mt-1 text-xs text-muted-foreground">
									{t("bets.pending.numberAmount", {
										amount: formatAmount(bet.amount),
										number: bet.number,
									})}
								</div>
							</div>
							<StatusBadge closeAt={draw?.closeAt} status={bet.status} />
						</div>
					</motion.div>
				);
			})}
		</div>
	);
}
