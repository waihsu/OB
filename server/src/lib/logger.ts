type LogContext = Record<string, unknown>;
type LogLevel = "error" | "info" | "warn";

const errorFields = (error: unknown) => {
	if (error instanceof Error) {
		return { errorMessage: error.message, errorName: error.name };
	}

	return { errorMessage: String(error) };
};

const write = (level: LogLevel, event: string, context: LogContext = {}) => {
	const entry = JSON.stringify({
		event,
		level,
		...context,
	});

	if (level === "error") {
		console.error(entry);
		return;
	}

	if (level === "warn") {
		console.warn(entry);
		return;
	}

	console.info(entry);
};

export const logger = {
	error: (event: string, context?: LogContext) => write("error", event, context),
	info: (event: string, context?: LogContext) => write("info", event, context),
	warn: (event: string, context?: LogContext) => write("warn", event, context),
};

export const logError = (event: string, error: unknown, context?: LogContext) =>
	logger.error(event, { ...context, ...errorFields(error) });
