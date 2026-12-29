export const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);
