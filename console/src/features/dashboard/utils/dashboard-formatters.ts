export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

export const formatTime = (value: string | null) =>
	value
		? new Intl.DateTimeFormat("en", {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(new Date(value))
		: "-";
