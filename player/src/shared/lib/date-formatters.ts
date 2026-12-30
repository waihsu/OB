const MYANMAR_MONTHS = [
	"ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်",
	"ဇူလိုင်", "ဩဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ",
];
const MYANMAR_WEEKDAYS = ["တနင်္ဂနွေ", "တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ"];
const ENGLISH_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MYANMAR_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const toMyanmarDigits = (value: string) => value.replace(/\d/g, (digit) => MYANMAR_DIGITS[Number(digit)] ?? digit);

const getParts = (value: string, options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Asia/Yangon" })
		.formatToParts(new Date(value))
		.reduce<Record<string, string>>((parts, part) => {
			if (part.type !== "literal") parts[part.type] = part.value;
			return parts;
		}, {});

export const formatPlayerDateTime = (value: string, language = "en") => {
	if (!language.toLowerCase().startsWith("my")) {
		return new Intl.DateTimeFormat("en-US", {
			dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Yangon",
		}).format(new Date(value));
	}

	const parts = getParts(value, {
		day: "numeric", hour: "2-digit", hourCycle: "h23", minute: "2-digit",
		month: "numeric", year: "numeric",
	});
	const month = MYANMAR_MONTHS[Number(parts.month) - 1] ?? parts.month;
	return toMyanmarDigits(`${parts.day} ${month} ${parts.year}၊ ${parts.hour}:${parts.minute}`);
};

export const formatPlayerFullDate = (value: string, language = "en") => {
	if (!language.toLowerCase().startsWith("my")) {
		return new Intl.DateTimeFormat("en-US", {
			dateStyle: "full", timeZone: "Asia/Yangon",
		}).format(new Date(value));
	}

	const parts = getParts(value, { day: "numeric", month: "numeric", weekday: "long", year: "numeric" });
	const weekday = MYANMAR_WEEKDAYS[ENGLISH_WEEKDAYS.indexOf(parts.weekday)];
	const month = MYANMAR_MONTHS[Number(parts.month) - 1] ?? parts.month;
	return `${weekday}၊ ${toMyanmarDigits(parts.day)} ${month} ${toMyanmarDigits(parts.year)}`;
};

export const formatPlayerTime = (value: string, language = "en") => {
	const parts = getParts(value, { hour: "2-digit", hourCycle: "h23", minute: "2-digit" });
	const time = `${parts.hour}:${parts.minute}`;
	return language.toLowerCase().startsWith("my") ? toMyanmarDigits(time) : time;
};
