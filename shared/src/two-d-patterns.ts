export const MAX_BET_NUMBERS_PER_BATCH = 100;

export type TwoDPatternKind =
	| "back"
	| "brake"
	| "direct"
	| "double"
	| "evenEven"
	| "evenOdd"
	| "front"
	| "oddEven"
	| "oddOdd"
	| "reverse"
	| "round";

export type TwoDPatternInputMode = "none" | "oneDigit" | "twoDigits";

export type TwoDPatternDefinition = {
	code: string;
	inputMode: TwoDPatternInputMode;
	kind: TwoDPatternKind;
};

export type TwoDPatternError =
	| "inputNotAllowed"
	| "oneDigitRequired"
	| "twoDigitsRequired";

export type TwoDPatternResult =
	| {
			numbers: string[];
			ok: true;
	  }
	| {
			error: TwoDPatternError;
			ok: false;
	  };

export const TWO_D_PATTERNS: TwoDPatternDefinition[] = [
	{ code: "d", inputMode: "twoDigits", kind: "direct" },
	{ code: "r", inputMode: "twoDigits", kind: "reverse" },
	{ code: "f", inputMode: "oneDigit", kind: "front" },
	{ code: "g", inputMode: "oneDigit", kind: "back" },
	{ code: "a", inputMode: "none", kind: "double" },
	{ code: "b", inputMode: "oneDigit", kind: "brake" },
	{ code: "t", inputMode: "oneDigit", kind: "round" },
	{ code: "c", inputMode: "none", kind: "evenEven" },
	{ code: "v", inputMode: "none", kind: "oddOdd" },
	{ code: "u", inputMode: "none", kind: "oddEven" },
	{ code: "y", inputMode: "none", kind: "evenOdd" },
];

const digits = Array.from({ length: 10 }, (_, index) => String(index));
const evenDigits = ["0", "2", "4", "6", "8"];
const oddDigits = ["1", "3", "5", "7", "9"];

const pairDigits = (leftDigits: string[], rightDigits: string[]) =>
	leftDigits.flatMap((left) => rightDigits.map((right) => `${left}${right}`));

export const uniqueTwoDNumbers = (numbers: string[]) =>
	[...new Set(numbers)].filter((number) => /^\d{2}$/.test(number)).sort();

const ensureInput = (
	input: string,
	mode: TwoDPatternInputMode,
): { ok: true } | { error: TwoDPatternError; ok: false } => {
	if (mode === "none") {
		return input.length === 0
			? { ok: true }
			: { error: "inputNotAllowed", ok: false };
	}

	if (mode === "oneDigit") {
		return /^\d$/.test(input)
			? { ok: true }
			: { error: "oneDigitRequired", ok: false };
	}

	return /^\d{2}$/.test(input)
		? { ok: true }
		: { error: "twoDigitsRequired", ok: false };
};

export const expandTwoDPattern = (
	kind: TwoDPatternKind,
	input = "",
): TwoDPatternResult => {
	const definition = TWO_D_PATTERNS.find((pattern) => pattern.kind === kind);
	const validation = ensureInput(input, definition?.inputMode ?? "none");

	if (!validation.ok) {
		return validation;
	}

	switch (kind) {
		case "direct":
			return { numbers: [input], ok: true };
		case "reverse":
			return {
				numbers: uniqueTwoDNumbers([input, [...input].reverse().join("")]),
				ok: true,
			};
		case "front":
			return { numbers: digits.map((digit) => `${input}${digit}`), ok: true };
		case "back":
			return { numbers: digits.map((digit) => `${digit}${input}`), ok: true };
		case "brake":
			return {
				numbers: pairDigits(digits, digits).filter((number) => {
					const sum = Number(number[0]) + Number(number[1]);
					return String(sum % 10) === input;
				}),
				ok: true,
			};
		case "round":
			return {
				numbers: uniqueTwoDNumbers([
					...digits.map((digit) => `${input}${digit}`),
					...digits.map((digit) => `${digit}${input}`),
				]),
				ok: true,
			};
		case "double":
			return { numbers: digits.map((digit) => `${digit}${digit}`), ok: true };
		case "evenEven":
			return { numbers: pairDigits(evenDigits, evenDigits), ok: true };
		case "oddOdd":
			return { numbers: pairDigits(oddDigits, oddDigits), ok: true };
		case "oddEven":
			return { numbers: pairDigits(oddDigits, evenDigits), ok: true };
		case "evenOdd":
			return { numbers: pairDigits(evenDigits, oddDigits), ok: true };
		default:
			return { numbers: [], ok: true };
	}
};
