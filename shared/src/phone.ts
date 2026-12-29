const MYANMAR_DIGITS = "၀၁၂၃၄၅၆၇၈၉";

const toAsciiDigits = (value: string) =>
	value.replace(/[၀-၉]/g, (digit) => String(MYANMAR_DIGITS.indexOf(digit)));

export const sanitizeMyanmarPhoneInput = (value: string) =>
	toAsciiDigits(value)
		.replace(/[^\d+]/g, "")
		.replace(/(?!^)\+/g, "")
		.slice(0, 13);

export const normalizeMyanmarPhone = (value: string): string | undefined => {
	const ascii = toAsciiDigits(value.trim());
	if (/[^\d+\s().-]/.test(ascii) || /\+(?!^)/.test(ascii)) return undefined;

	const compact = ascii.replace(/[\s().-]/g, "");
	const digits = compact.startsWith("+") ? compact.slice(1) : compact;
	const national = digits.startsWith("95") ? `0${digits.slice(2)}` : digits;

	return /^09\d{7,9}$/.test(national) ? national : undefined;
};

export const isMyanmarPhone = (value: string) =>
	normalizeMyanmarPhone(value) !== undefined;
