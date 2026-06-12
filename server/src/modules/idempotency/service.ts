import { and, eq, sql } from "drizzle-orm";
import { idempotencyKeys } from "../../database/schema/domain";
import { conflict } from "../../lib/errors";

type IdempotencyExecutor = any;

const stableStringify = (value: unknown): string => {
	if (value === null || typeof value !== "object") {
		return JSON.stringify(value);
	}

	if (Array.isArray(value)) {
		return `[${value.map((item) => stableStringify(item)).join(",")}]`;
	}

	const record = value as Record<string, unknown>;
	return `{${Object.keys(record)
		.sort()
		.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
		.join(",")}}`;
};

const toHex = (buffer: ArrayBuffer) =>
	[...new Uint8Array(buffer)]
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");

export const createRequestHash = async (payload: unknown) => {
	const bytes = new TextEncoder().encode(stableStringify(payload));
	const digest = await crypto.subtle.digest("SHA-256", bytes);

	return toHex(digest);
};

export const findIdempotentResponse = async <T>(
	executor: IdempotencyExecutor,
	input: {
		key?: string;
		requestHash: string;
		scope: string;
		userId: string;
	},
) => {
	if (!input.key) {
		return null;
	}

	await executor.execute(
		sql`select pg_advisory_xact_lock(hashtext(${input.scope}), hashtext(${`${input.userId}:${input.key}`}))`,
	);

	const [existing] = await executor
		.select()
		.from(idempotencyKeys)
		.where(
			and(
				eq(idempotencyKeys.scope, input.scope),
				eq(idempotencyKeys.userId, input.userId),
				eq(idempotencyKeys.key, input.key),
			),
		)
		.limit(1);

	if (!existing) {
		return null;
	}

	if (existing.requestHash !== input.requestHash) {
		throw conflict("Idempotency key was already used for a different request");
	}

	return existing.responseBody as T;
};

export const saveIdempotentResponse = async (
	executor: IdempotencyExecutor,
	input: {
		key?: string;
		requestHash: string;
		responseBody: unknown;
		scope: string;
		userId: string;
	},
) => {
	if (!input.key) {
		return;
	}

	await executor.insert(idempotencyKeys).values({
		key: input.key,
		requestHash: input.requestHash,
		responseBody: input.responseBody,
		scope: input.scope,
		userId: input.userId,
	}).returning();
};
