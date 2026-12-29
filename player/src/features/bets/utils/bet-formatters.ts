import { ApiError } from "@/shared/api/http";
import type { Draw } from "@/entities/operations/types";

const MYANMAR_TIME_ZONE = "Asia/Yangon";

export const getLocaleTag = (language?: string) =>
	language?.toLowerCase().startsWith("my") ? "my-MM" : "en-US";

export const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

export const createClientIdempotencyKey = () =>
	typeof crypto !== "undefined" && "randomUUID" in crypto
		? crypto.randomUUID()
		: `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const formatDateTime = (value: string, language?: string) =>
	new Intl.DateTimeFormat(getLocaleTag(language), {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: MYANMAR_TIME_ZONE,
	}).format(new Date(value));

const getMyanmarClock = (value: string) =>
	new Intl.DateTimeFormat("en-GB", {
		hour: "2-digit",
		hourCycle: "h23",
		minute: "2-digit",
		timeZone: MYANMAR_TIME_ZONE,
	}).format(new Date(value));

const getTwoDResultOffsetMinutes = (closeAt: string) => {
	const clock = getMyanmarClock(closeAt);

	if (clock === "11:45" || clock === "16:15") {
		return 15;
	}

	if (clock === "11:31") {
		return 29;
	}

	return 30;
};

export const getResultTime = (draw: Draw) =>
	draw.gameType === "two_d"
		? new Date(
				Date.parse(draw.closeAt) + getTwoDResultOffsetMinutes(draw.closeAt) * 60_000,
			).toISOString()
		: draw.closeAt;

export const isBettableDraw = (draw: Draw, now = Date.now()) =>
	draw.status === "open" && Date.parse(draw.closeAt) > now;

export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};
