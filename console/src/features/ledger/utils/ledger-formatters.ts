import { ApiError } from "@/shared/api/http";

export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const formatSignedAmount = (value: number) =>
	`${value > 0 ? "+" : ""}${formatAmount(value)}`;

export const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};
