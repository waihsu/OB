import type { Bet, Draw, DrawStatus } from "@/entities/operations/types";

export const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

export const displayDrawStatus = (draw?: Draw): DrawStatus | "unknown" => {
	if (!draw) {
		return "unknown";
	}

	if (draw.status === "open" && !isBettableDraw(draw)) {
		return "closed";
	}

	return draw.status;
};

export const getBetContext = (bet: Bet, draw?: Draw) => {
	if (!draw) {
		return "Draw details unavailable.";
	}

	if (bet.status !== "pending") {
		return "Finalized.";
	}

	switch (displayDrawStatus(draw)) {
		case "draft":
			return "Draw is still draft.";
		case "open":
			return "Waiting for draw close.";
		case "closed":
			return "Waiting for result entry.";
		case "resulted":
			return "Result entered; settle next.";
		case "settled":
			return "Draw settled; refresh if status is still pending.";
		case "cancelled":
			return "Draw cancelled.";
		case "unknown":
			return "Draw details unavailable.";
	}
};
