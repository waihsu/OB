export type RateLimitBucket = {
	count: number;
	resetAt: number;
};

export type RateLimitStoreInput = {
	key: string;
	now: number;
	windowMs: number;
};

export type RateLimitStore = {
	cleanupExpired?: (now: number) => Promise<void> | void;
	increment: (input: RateLimitStoreInput) => Promise<RateLimitBucket> | RateLimitBucket;
};

export const createMemoryRateLimitStore = (): RateLimitStore => {
	const buckets = new Map<string, RateLimitBucket>();

	return {
		cleanupExpired(now) {
			for (const [key, bucket] of buckets) {
				if (bucket.resetAt <= now) {
					buckets.delete(key);
				}
			}
		},
		increment({ key, now, windowMs }) {
			const current = buckets.get(key);

			if (!current || current.resetAt <= now) {
				const next = {
					count: 1,
					resetAt: now + windowMs,
				};

				buckets.set(key, next);
				return next;
			}

			current.count += 1;
			return current;
		},
	};
};
