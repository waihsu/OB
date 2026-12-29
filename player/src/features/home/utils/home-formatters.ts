import type { Bet, Draw } from "@/entities/operations/types";

const MYANMAR_TIME_ZONE = "Asia/Yangon";

export const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

export const formatDateTime = (value: string, language = "en") =>
	new Intl.DateTimeFormat(language === "my" ? "my-MM" : "en-US", {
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

const getTwoDScheduledResultTime = (closeAt: string) => {
	const clock = getMyanmarClock(closeAt);

	// The daily Thai 2D market has two published result windows.  A draw's
	// closeAt is the final betting cutoff, so it must never be displayed as a
	// result time in a player-facing result card.  Keep the legacy cutoffs here
	// as well so historic draws receive the correct published window.
	if (["11:00", "11:30", "11:31", "11:45"].includes(clock)) {
		return "12:00:00";
	}

	if (["15:00", "15:30", "16:15"].includes(clock)) {
		return "16:30:00";
	}

	return null;
};

export const getResultTime = (draw: Draw) => {
	if (draw.gameType !== "two_d") {
		return draw.settledAt ?? draw.updatedAt;
	}

	const scheduledTime = getTwoDScheduledResultTime(draw.closeAt);

	if (!scheduledTime) {
		return draw.settledAt ?? draw.updatedAt;
	}

	return new Date(
		`${getMyanmarDayKey(draw.closeAt)}T${scheduledTime}+06:30`,
	).toISOString();
};

export const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

export const getDrawTimingLabel = (draw: Draw, now = Date.now(), language = "my") => {
	const closeAt = Date.parse(draw.closeAt);
	const minutes = Math.max(0, Math.ceil((closeAt - now) / 60_000));
	const isMyanmar = language === "my";

	if (minutes <= 0) {
		return isMyanmar ? "ထိုးခြင်း ပိတ်ထားသည်" : "Closed for betting";
	}

	if (minutes < 60) {
		return isMyanmar ? `${minutes} မိနစ် ကျန်` : `${minutes} min left`;
	}

	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;

	if (isMyanmar) {
		return remainingMinutes > 0
			? `${hours} နာရီ ${remainingMinutes} မိနစ် ကျန်`
			: `${hours} နာရီ ကျန်`;
	}

	return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m left` : `${hours}h left`;
};

export const getWonBetCount = (bets: Bet[]) =>
	bets.filter((bet) => bet.status === "won").length;
