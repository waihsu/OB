type EndpointConfig = {
	headers?: Record<string, string>;
	method?: "GET" | "POST";
	name: string;
	path: string;
	weight: number;
};

type RequestResult = {
	durationMs: number;
	ok: boolean;
	status: number;
};

type LevelResult = {
	concurrency: number;
	durationSeconds: number;
	errorRate: number;
	failed: number;
	p50Ms: number;
	p95Ms: number;
	p99Ms: number;
	requests: number;
	rps: number;
	success: number;
};

const numberEnv = (key: string, fallback: number) => {
	const raw = Bun.env[key]?.trim();

	if (!raw) {
		return fallback;
	}

	const value = Number.parseInt(raw, 10);

	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${key} must be a positive integer`);
	}

	return value;
};

const baseUrl = (Bun.env.LOAD_TEST_BASE_URL ?? "http://localhost:3000").replace(
	/\/$/,
	"",
);
const productionOrigins = new Set(["https://ob-api.hsuwai.workers.dev"]);
const targetOrigin = new URL(baseUrl).origin;
const isProductionTarget = productionOrigins.has(targetOrigin);
const allowProduction = Bun.env.LOAD_TEST_ALLOW_PRODUCTION === "true";

if (isProductionTarget && !allowProduction) {
	throw new Error(
		"Refusing to load test production. Set LOAD_TEST_ALLOW_PRODUCTION=true only for a deliberate read-only baseline.",
	);
}

const durationSeconds = numberEnv("LOAD_TEST_DURATION_SECONDS", 10);
const maxP95Ms = numberEnv("LOAD_TEST_MAX_P95_MS", 1_000);
const maxErrorRatePercent = numberEnv("LOAD_TEST_MAX_ERROR_RATE_PERCENT", 1);
const requestIntervalMs = numberEnv("LOAD_TEST_REQUEST_INTERVAL_MS", 1_000);
const concurrencyLevels = (Bun.env.LOAD_TEST_CONCURRENCY_LEVELS ?? "10,25,50,100,150,200")
	.split(",")
	.map((level) => Number.parseInt(level.trim(), 10))
	.filter((level) => Number.isFinite(level) && level > 0);

if (concurrencyLevels.length === 0) {
	throw new Error("LOAD_TEST_CONCURRENCY_LEVELS must include at least one level");
}

const endpoints: EndpointConfig[] = [
	{
		name: "health",
		path: "/health",
		weight: 2,
	},
];

const healthCheckToken = Bun.env.HEALTH_CHECK_TOKEN?.trim();

if (healthCheckToken) {
	endpoints.push({
		headers: {
			"x-health-check-token": healthCheckToken,
		},
		name: "health-db",
		path: "/health/db",
		weight: 1,
	});
}

const weightedEndpoints = endpoints.flatMap((endpoint) =>
	Array.from({ length: endpoint.weight }, () => endpoint),
);

if (weightedEndpoints.length === 0) {
	throw new Error("At least one load-test endpoint is required");
}

const percentile = (values: number[], percentileValue: number) => {
	if (values.length === 0) {
		return 0;
	}

	const index = Math.min(
		values.length - 1,
		Math.ceil((percentileValue / 100) * values.length) - 1,
	);

	return values[index] ?? 0;
};

const runRequest = async (workerId: number, iteration: number): Promise<RequestResult> => {
	const endpoint = weightedEndpoints[(workerId + iteration) % weightedEndpoints.length];
	const start = performance.now();

	try {
		if (!endpoint) {
			throw new Error("No load-test endpoint selected");
		}

		const response = await fetch(`${baseUrl}${endpoint.path}`, {
			headers: endpoint.headers,
			method: endpoint.method ?? "GET",
		});

		await response.arrayBuffer();

		return {
			durationMs: performance.now() - start,
			ok: response.ok,
			status: response.status,
		};
	} catch {
		return {
			durationMs: performance.now() - start,
			ok: false,
			status: 0,
		};
	}
};

const runLevel = async (concurrency: number): Promise<LevelResult> => {
	const endAt = Date.now() + durationSeconds * 1_000;
	const results: RequestResult[] = [];

	await Promise.all(
		Array.from({ length: concurrency }, async (_, workerId) => {
			let iteration = 0;

			while (Date.now() < endAt) {
				results.push(await runRequest(workerId, iteration));
				iteration += 1;

				await sleep(requestIntervalMs);
			}
		}),
	);

	const durations = results
		.map((result) => result.durationMs)
		.sort((left, right) => left - right);
	const failed = results.filter((result) => !result.ok).length;
	const requests = results.length;

	return {
		concurrency,
		durationSeconds,
		errorRate: requests ? failed / requests : 1,
		failed,
		p50Ms: percentile(durations, 50),
		p95Ms: percentile(durations, 95),
		p99Ms: percentile(durations, 99),
		requests,
		rps: requests / durationSeconds,
		success: requests - failed,
	};
};

const formatMs = (value: number) => Math.round(value);
const sleep = (durationMs: number) =>
	new Promise((resolve) => setTimeout(resolve, durationMs));

const main = async () => {
	const startedAt = new Date();
	const results: LevelResult[] = [];

	console.log(
		JSON.stringify(
			{
				allowProduction,
				baseUrl,
				concurrencyLevels,
				durationSeconds,
				endpoints: endpoints.map((endpoint) => ({
					method: endpoint.method ?? "GET",
					name: endpoint.name,
					path: endpoint.path,
					weight: endpoint.weight,
				})),
				maxErrorRatePercent,
				maxP95Ms,
				requestIntervalMs,
				startedAt: startedAt.toISOString(),
			},
			null,
			2,
		),
	);

	for (const concurrency of concurrencyLevels) {
		const result = await runLevel(concurrency);
		results.push(result);

		console.log(
			[
				`concurrency=${result.concurrency}`,
				`requests=${result.requests}`,
				`rps=${result.rps.toFixed(1)}`,
				`p50=${formatMs(result.p50Ms)}ms`,
				`p95=${formatMs(result.p95Ms)}ms`,
				`p99=${formatMs(result.p99Ms)}ms`,
				`errors=${(result.errorRate * 100).toFixed(2)}%`,
			].join(" "),
		);
	}

	const passingResults = results.filter(
		(result) =>
			result.p95Ms <= maxP95Ms &&
			result.errorRate * 100 <= maxErrorRatePercent,
	);
	const recommendedReadRequestWorkers =
		passingResults.at(-1)?.concurrency ?? 0;
	const summary = {
		allowProduction,
		baseUrl,
		completedAt: new Date().toISOString(),
		criteria: {
			maxErrorRatePercent,
			maxP95Ms,
		},
		// This is a read-request worker count, not a real active-player capacity claim.
		recommendedReadRequestWorkers,
		results: results.map((result) => ({
			...result,
			errorRatePercent: Number((result.errorRate * 100).toFixed(2)),
			p50Ms: formatMs(result.p50Ms),
			p95Ms: formatMs(result.p95Ms),
			p99Ms: formatMs(result.p99Ms),
			rps: Number(result.rps.toFixed(1)),
		})),
	};

	console.log(JSON.stringify(summary, null, 2));
};

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
