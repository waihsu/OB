import { ApiError } from "@/shared/api/http";
import type { Draw, DrawGameType } from "@/entities/operations/types";

export const toDateTimeLocal = (date: Date) => {
	const offsetMs = date.getTimezoneOffset() * 60_000;
	return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

export const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const formatClockTime = (value: number) =>
	new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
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
