import { ApiError } from "@/shared/api/http";

export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const formatDateTime = (value: string | null) =>
	value
		? new Intl.DateTimeFormat("en", {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(new Date(value))
		: "Using default values";

export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};
