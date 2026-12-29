import { motion, useReducedMotion } from "framer-motion";
import { ReceiptText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/premium";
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
			<EmptyState
				description={t("bets.pending.noActiveDescription")}
				icon={ReceiptText}
				title={t("bets.pending.noActive")}
			/>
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
