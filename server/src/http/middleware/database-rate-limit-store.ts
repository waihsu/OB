import { pool } from "../../database/postgres";
import type {
	RateLimitBucket,
	RateLimitStore,
	RateLimitStoreInput,
} from "./rate-limit-store";

type RateLimitRow = {
	count: number | string;
	reset_at: Date | string;
};

type QueryResult = {
	rows?: RateLimitRow[];
};

const getResetAtMs = (value: Date | string) =>
	value instanceof Date ? value.getTime() : new Date(value).getTime();

export const createDatabaseRateLimitStore = (): RateLimitStore => ({
	async cleanupExpired(now) {
		await pool.query("delete from rate_limit_buckets where reset_at <= $1", [
			new Date(now),
		]);
	},
	async increment({
		key,
		now,
		windowMs,
	}: RateLimitStoreInput): Promise<RateLimitBucket> {
		const resetAt = new Date(now + windowMs);
		const nowAt = new Date(now);
		const result = (await pool.query(
			`
				insert into rate_limit_buckets (bucket_key, count, reset_at, updated_at)
				values ($1, 1, $2, now())
				on conflict (bucket_key) do update set
					count = case
						when rate_limit_buckets.reset_at <= $3 then 1
						else rate_limit_buckets.count + 1
					end,
					reset_at = case
						when rate_limit_buckets.reset_at <= $3 then excluded.reset_at
						else rate_limit_buckets.reset_at
					end,
					updated_at = now()
				returning count, reset_at
			`,
			[key, resetAt, nowAt],
		)) as QueryResult;
		const row = result.rows?.[0];

		if (!row) {
			throw new Error("Rate limit bucket could not be updated");
		}

		return {
			count: Number(row.count),
			resetAt: getResetAtMs(row.reset_at),
		};
	},
});
