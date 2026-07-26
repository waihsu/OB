import { env } from "../../config/env";

const legacyAlgorithm = "ob-hmac-sha256";
const legacyVersion = "v1";
const algorithm = "pbkdf2-sha256";
const version = "v2";
const iterations = 100_000;
const keyLengthBits = 256;
const encoder = new TextEncoder();

const toBase64Url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");

const fromBase64Url = (value: string) => {
	const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
	const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
	const binary = atob(padded);

	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

const constantTimeEqual = (left: Uint8Array, right: Uint8Array) => {
	if (left.length !== right.length) return false;

	let result = 0;
	for (let index = 0; index < left.length; index += 1) {
		result |= (left[index] ?? 0) ^ (right[index] ?? 0);
	}

	return result === 0;
};

const derivePbkdf2Key = async (password: string, salt: Uint8Array, rounds: number) => {
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(password.normalize("NFKC")),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const bits = await crypto.subtle.deriveBits(
		{ hash: "SHA-256", iterations: rounds, name: "PBKDF2", salt },
		key,
		keyLengthBits,
	);

	return new Uint8Array(bits);
};

const deriveLegacyKey = async (password: string, salt: Uint8Array) => {
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(env.BETTER_AUTH_SECRET),
		{ hash: "SHA-256", name: "HMAC" },
		false,
		["sign"],
	);
	const message = new Uint8Array([...salt, ...encoder.encode(password.normalize("NFKC"))]);
	return new Uint8Array(await crypto.subtle.sign("HMAC", key, message));
};

export const hashPassword = async (password: string) => {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const key = await derivePbkdf2Key(password, salt, iterations);

	return [algorithm, version, String(iterations), toBase64Url(salt), toBase64Url(key)].join("$");
};

const verifyPbkdf2Password = async (parts: string[], password: string) => {
	const [, hashVersion, rawIterations, rawSalt, rawKey] = parts;
	const rounds = Number(rawIterations);
	if (hashVersion !== version || !Number.isSafeInteger(rounds) || rounds < iterations || !rawSalt || !rawKey) return false;

	try {
		const actualKey = await derivePbkdf2Key(password, fromBase64Url(rawSalt), rounds);
		return constantTimeEqual(actualKey, fromBase64Url(rawKey));
	} catch {
		return false;
	}
};

const verifyLegacyPassword = async (parts: string[], password: string) => {
	const [, hashVersion, rawSalt, rawKey] = parts;
	if (hashVersion !== legacyVersion || !rawSalt || !rawKey) return false;

	try {
		const actualKey = await deriveLegacyKey(password, fromBase64Url(rawSalt));
		return constantTimeEqual(actualKey, fromBase64Url(rawKey));
	} catch {
		return false;
	}
};

export const verifyPassword = async (input: { hash: string; password: string }) => {
	const parts = input.hash.split("$");
	if (parts[0] === algorithm) return verifyPbkdf2Password(parts, input.password);
	if (parts[0] === legacyAlgorithm) return verifyLegacyPassword(parts, input.password);
	return false;
};
