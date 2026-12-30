import { ApiError } from "@/shared/api/http";
import type { Draw, DrawGameType } from "@/entities/operations/types";

export const toDateTimeLocal = (date: Date) => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		day: "2-digit",
		hour: "2-digit",
		hourCycle: "h23",
		minute: "2-digit",
		month: "2-digit",
		timeZone: "Asia/Yangon",
		year: "numeric",
	}).formatToParts(date).reduce<Record<string, string>>((result, part) => {
		if (part.type !== "literal") result[part.type] = part.value;
		return result;
	}, {});
	return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
};

export const fromDateTimeLocal = (value: string) => {
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
		return new Date(Number.NaN);
	}
	return new Date(`${value}:00+06:30`);
};

export const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "Asia/Yangon",
	}).format(new Date(value));

export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const formatClockTime = (value: number) =>
	new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		hourCycle: "h23",
		minute: "2-digit",
		second: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(value);

export const getDrawLabel = (gameType: DrawGameType) =>
	gameType === "three_d" ? "3D" : "2D";

export const getDrawNumberLength = (draw: Pick<Draw, "gameType">) =>
	draw.gameType === "three_d" ? 3 : 2;

export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};
