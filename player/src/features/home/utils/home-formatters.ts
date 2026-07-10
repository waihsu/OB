import type { Bet, Draw } from "@/entities/operations/types";

const MYANMAR_TIME_ZONE = "Asia/Yangon";

export const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

export const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: MYANMAR_TIME_ZONE,
	}).format(new Date(value));

export const getMyanmarDayKey = (value: Date | number | string = new Date()) => {
	const date = new Date(value);
	const parts = new Intl.DateTimeFormat("en", {
		day: "2-digit",
		month: "2-digit",
		timeZone: MYANMAR_TIME_ZONE,
		year: "numeric",
	}).formatToParts(date);
	const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));

	return `${byType.year ?? "1970"}-${byType.month ?? "01"}-${byType.day ?? "01"}`;
};

export const isTodayInMyanmar = (value: Date | number | string, now = Date.now()) =>
	getMyanmarDayKey(value) === getMyanmarDayKey(now);

const getMyanmarClock = (value: string) =>
	new Intl.DateTimeFormat("en-GB", {
		hour: "2-digit",
		hourCycle: "h23",
		minute: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(new Date(value));

const getTwoDResultOffsetMinutes = (closeAt: string) => {
	const clock = getMyanmarClock(closeAt);

	if (clock === "11:45" || clock === "16:15") {
		return 15;
	}

	if (clock === "11:31") {
		return 29;
	}

	return 30;
};

export const getResultTime = (draw: Draw) =>
	draw.gameType === "two_d"
		? new Date(
				Date.parse(draw.closeAt) + getTwoDResultOffsetMinutes(draw.closeAt) * 60_000,
			).toISOString()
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
