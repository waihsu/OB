import { ApiError } from "@/shared/api/http";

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

export const formatMetadata = (metadata: unknown) => {
	if (!metadata) {
		return "-";
	}

	try {
		return JSON.stringify(metadata);
	} catch {
		return String(metadata);
	}
};
