import type { Bet, Draw } from "@/entities/operations/types";

export const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

export const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

export const getResultTime = (draw: Draw) =>
	draw.name.startsWith("Thai 2D ")
		? new Date(Date.parse(draw.closeAt) + 30 * 60_000).toISOString()
		: draw.closeAt;

export const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

export const getDrawTimingLabel = (draw: Draw, now = Date.now()) => {
	const closeAt = Date.parse(draw.closeAt);
	const minutes = Math.max(0, Math.ceil((closeAt - now) / 60_000));

	if (minutes <= 0) {
		return "Closed for betting";
	}

	if (minutes < 60) {
		return `${minutes} min left`;
	}

	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;

	return remainingMinutes > 0
		? `${hours}h ${remainingMinutes}m left`
		: `${hours}h left`;
};

export const getWonBetCount = (bets: Bet[]) =>
	bets.filter((bet) => bet.status === "won").length;
