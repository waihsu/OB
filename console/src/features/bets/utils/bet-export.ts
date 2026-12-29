import type { Bet, Draw } from "@/entities/operations/types";
import { downloadCsv } from "@/shared/export/csv";
import { displayDrawStatus } from "./draw-state";

export const exportBetsCsv = (rows: Bet[], drawsById: Map<string, Draw>) => {
	downloadCsv(
		"bets.csv",
		[
			"id",
			"drawId",
			"drawName",
			"drawStatus",
			"number",
			"amount",
			"odds",
			"payout",
			"status",
			"userId",
			"placedByUserId",
			"cancelledByUserId",
			"cancelledAt",
			"createdAt",
			"updatedAt",
		],
		rows.map((bet) => {
			const draw = drawsById.get(bet.drawId);

			return [
				bet.id,
				bet.drawId,
				draw?.name,
				displayDrawStatus(draw),
				bet.number,
				bet.amount,
				bet.odds,
				bet.payout,
				bet.status,
				bet.userId,
				bet.placedByUserId,
				bet.cancelledByUserId,
				bet.cancelledAt,
				bet.createdAt,
				bet.updatedAt,
			];
		}),
	);
};
