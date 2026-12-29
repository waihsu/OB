import type { Draw, DrawStatus } from "@/entities/operations/types";
import { formatDateTime } from "./draw-formatters";
import { displayStatus } from "./draw-status";

export const workflowSteps = [
	{ label: "Open", statuses: ["draft", "open"] },
	{ label: "Closed", statuses: ["closed"] },
	{ label: "Review", statuses: ["result_pending_review"] },
	{ label: "Confirmed", statuses: ["resulted"] },
	{ label: "Settled", statuses: ["settled"] },
] as const;

export const getCurrentStepIndex = (status: DrawStatus) => {
	if (status === "cancelled") {
		return -1;
	}

	return workflowSteps.findIndex((step) => step.statuses.includes(status as never));
};

export const getNextStepText = (draw: Draw) => {
	const status = displayStatus(draw);

	switch (status) {
		case "draft":
			return "Draft draw is not public yet.";
		case "open":
			return "Accepting bets until close time.";
		case "closed":
			return "Enter the two-digit result.";
		case "result_pending_review":
			return "A different authorised operator must confirm the result.";
		case "resulted":
			return "Settle to finalize winners and losers.";
		case "settled":
			return draw.settledAt
				? `Settled ${formatDateTime(draw.settledAt)}.`
				: "Settled.";
		case "cancelled":
			return "Cancelled.";
	}
};
