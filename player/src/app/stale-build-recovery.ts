const staleBuildReloadKey = "ob-player-stale-build-reload-at";
const staleBuildReloadCooldownMs = 30_000;
const staleBuildRecoveryParam = "__ob_refresh";

const recoverableErrorPatterns = [
	"Failed to fetch dynamically imported module",
	"Failed to load module script",
	"Importing a module script failed",
	"error loading dynamically imported module",
	"Expected a JavaScript-or-Wasm module script",
	"MIME type of \"text/html\"",
	"MIME type of 'text/html'",
	"MIME type ('text/html')",
	"Strict MIME type checking",
	"Cannot read properties of undefined (reading 'component')",
	"Cannot read property 'component' of undefined",
	"vite:preloadError",
];

const getErrorText = (error: unknown) => {
	if (typeof error === "string") {
		return error;
	}

	if (error instanceof Error) {
		return `${error.name}: ${error.message}`;
	}

	if (error && typeof error === "object") {
		const event = error as {
			message?: unknown;
			reason?: unknown;
			type?: unknown;
		};

		return [event.type, event.message, event.reason]
			.filter(Boolean)
			.map((value) => String(value))
			.join(" ");
	}

	return "";
};

export const isRecoverableStaleBuildError = (error: unknown) => {
	const text = getErrorText(error);

	return recoverableErrorPatterns.some((pattern) => text.includes(pattern));
};

export const isStaleAssetLoadTarget = (target: EventTarget | null) => {
	if (
		typeof HTMLScriptElement !== "undefined" &&
		target instanceof HTMLScriptElement
	) {
		return target.src.includes("/assets/");
	}

	if (
		typeof HTMLLinkElement !== "undefined" &&
		target instanceof HTMLLinkElement
	) {
		return target.href.includes("/assets/");
	}

	return false;
};

type ReloadForFreshBuildOptions = {
	cacheBust?: boolean;
	force?: boolean;
};

const readLastReloadAt = () => {
	try {
		return Number(sessionStorage.getItem(staleBuildReloadKey) ?? 0);
	} catch {
		return 0;
	}
};

const writeLastReloadAt = (value: number) => {
	try {
		sessionStorage.setItem(staleBuildReloadKey, String(value));
	} catch {
		// Storage can be blocked in private or hardened browser modes.
	}
};

export const stripStaleBuildRecoveryParam = () => {
	const url = new URL(window.location.href);

	if (!url.searchParams.has(staleBuildRecoveryParam)) {
		return;
	}

	url.searchParams.delete(staleBuildRecoveryParam);
	window.history.replaceState(window.history.state, "", url);
};

export const reloadForFreshBuild = ({
	cacheBust = true,
	force = false,
}: ReloadForFreshBuildOptions = {}) => {
	const lastReloadAt = readLastReloadAt();
	const now = Date.now();

	if (!force && now - lastReloadAt < staleBuildReloadCooldownMs) {
		return false;
	}

	writeLastReloadAt(now);

	if (cacheBust) {
		const url = new URL(window.location.href);
		url.searchParams.set(staleBuildRecoveryParam, String(now));
		window.location.replace(url);
		return true;
	}

	window.location.reload();
	return true;
};
