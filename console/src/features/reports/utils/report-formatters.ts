import { ApiError } from "@/shared/api/http";

export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const formatDateInput = (value: Date) => {
	const year = value.getFullYear();
	const month = String(value.getMonth() + 1).padStart(2, "0");
	const date = String(value.getDate()).padStart(2, "0");
	return `${year}-${month}-${date}`;
};

export const getDayRange = (dateValue: string) => {
	const [year, month, date] = dateValue.split("-").map(Number);
	const start = new Date(year, month - 1, date);
	const end = new Date(year, month - 1, date + 1);

	return {
		endAt: end.toISOString(),
		startAt: start.toISOString(),
	};
};

export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};
