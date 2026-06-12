import { env } from "../../config/env";

const algorithm = "ob-hmac-sha256";
const version = "v1";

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

const derivePasswordKey = async (password: string, salt: Uint8Array) => {
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(env.BETTER_AUTH_SECRET),
		{ hash: "SHA-256", name: "HMAC" },
		false,
		["sign"],
	);
	const message = new Uint8Array([
		...salt,
		...encoder.encode(password.normalize("NFKC")),
	]);
	const signature = await crypto.subtle.sign("HMAC", key, message);

	return new Uint8Array(signature);
};

const constantTimeEqual = (left: Uint8Array, right: Uint8Array) => {
	if (left.length !== right.length) {
		return false;
	}

	let result = 0;

	for (let index = 0; index < left.length; index += 1) {
		result |= (left[index] ?? 0) ^ (right[index] ?? 0);
	}

	return result === 0;
};

export const hashPassword = async (password: string) => {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const key = await derivePasswordKey(password, salt);

	return [
		algorithm,
		version,
		toBase64Url(salt),
		toBase64Url(key),
	].join("$");
};

export const verifyPassword = async (input: {
	hash: string;
	password: string;
}) => {
	const [hashAlgorithm, hashVersion, rawIterations, rawSalt, rawKey] =
		input.hash.split("$");

	if (
		hashAlgorithm !== algorithm ||
		hashVersion !== version ||
		!rawIterations ||
		!rawSalt
	) {
		return false;
	}

	const salt = fromBase64Url(rawIterations);
	const expectedKey = fromBase64Url(rawSalt);
	const actualKey = await derivePasswordKey(input.password, salt);

	return constantTimeEqual(actualKey, expectedKey);
};
