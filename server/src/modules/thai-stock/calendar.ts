const MYANMAR_TIME_ZONE = "Asia/Yangon";

export const getMyanmarDateKey = (date = new Date()) => {
	const parts = new Intl.DateTimeFormat("en", {
		day: "2-digit",
		month: "2-digit",
		timeZone: MYANMAR_TIME_ZONE,
		year: "numeric",
	}).formatToParts(date);
	const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));

	return `${byType.year ?? "1970"}-${byType.month ?? "01"}-${byType.day ?? "01"}`;
};

export const isMyanmarWeekend = (date = new Date()) => {
	const weekday = new Intl.DateTimeFormat("en", {
		timeZone: MYANMAR_TIME_ZONE,
		weekday: "short",
	}).format(date);

	return weekday === "Sat" || weekday === "Sun";
};
