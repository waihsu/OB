const readEnv = (key: string) => Bun.env[key] ?? process.env[key];

const databaseUrl = readEnv("DATABASE_URL")?.trim();
const hyperdriveName = readEnv("HYPERDRIVE_NAME")?.trim() || "ob-neon";

if (!databaseUrl) {
	throw new Error("DATABASE_URL is required to create Cloudflare Hyperdrive");
}

const command = [
	"wrangler",
	"hyperdrive",
	"create",
	hyperdriveName,
	"--connection-string",
	databaseUrl,
];

const child = Bun.spawn(["bunx", ...command], {
	stderr: "inherit",
	stdout: "pipe",
});

const output = await new Response(child.stdout).text();
const exitCode = await child.exited;

const redactedOutput = output.replaceAll(databaseUrl, "<DATABASE_URL>");

if (redactedOutput.trim()) {
	console.info(redactedOutput.trim());
}

if (exitCode !== 0) {
	process.exitCode = exitCode;
	throw new Error("Cloudflare Hyperdrive creation failed");
}

const idMatch =
	redactedOutput.match(/id\s*[:=]\s*([a-f0-9-]{16,})/i) ??
	redactedOutput.match(/([a-f0-9]{32})/i);

if (idMatch?.[1]) {
	console.info(
		`\nAdd this binding to server/wrangler.jsonc:\n\n` +
			`\"hyperdrive\": [\n` +
			`  {\n` +
			`    \"binding\": \"HYPERDRIVE\",\n` +
			`    \"id\": \"${idMatch[1]}\"\n` +
			`  }\n` +
			`]`,
	);
} else {
	console.info(
		"\nCopy the Hyperdrive id from the output above into server/wrangler.jsonc.",
	);
}
