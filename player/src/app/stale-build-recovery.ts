const staleBuildRecoveryStateKey = "ob-player-stale-build-recovery";
const staleBuildRecoveryWindowMs = 30_000;
const staleBuildRecoveryMaxAttempts = 2;
const staleBuildRecoveryParam = "__ob_refresh";

type StaleBuildRecoveryState = {
	attempts: number;
	startedAt: number;
};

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

const readRecoveryState = (): StaleBuildRecoveryState | null => {
	try {
		const value = sessionStorage.getItem(staleBuildRecoveryStateKey);

		if (!value) {
			return null;
		}

		const state = JSON.parse(value) as Partial<StaleBuildRecoveryState>;

		if (
			!state ||
			typeof state !== "object" ||
			typeof state.attempts !== "number" ||
			typeof state.startedAt !== "number"
		) {
			return null;
		}

		return state as StaleBuildRecoveryState;
	} catch {
		return null;
	}
};

const writeRecoveryState = (state: StaleBuildRecoveryState) => {
	try {
		sessionStorage.setItem(staleBuildRecoveryStateKey, JSON.stringify(state));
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
	const now = Date.now();
	const previousState = readRecoveryState();
	const isNewRecoveryWindow =
		!previousState || now - previousState.startedAt > staleBuildRecoveryWindowMs;
	const attempts = isNewRecoveryWindow ? 0 : previousState.attempts;

	if (!force && attempts >= staleBuildRecoveryMaxAttempts) {
		return false;
	}

	writeRecoveryState({
		attempts: force ? 1 : attempts + 1,
		startedAt: isNewRecoveryWindow || force ? now : previousState.startedAt,
	});

	if (cacheBust) {
		const url = new URL(window.location.href);
		url.searchParams.set(staleBuildRecoveryParam, String(now));
		window.location.replace(url);
		return true;
	}

	window.location.reload();
	return true;
};
