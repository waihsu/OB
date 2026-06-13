export const parseLimitNumbers = (value: string) =>
	Array.from(
		new Set(
			value
				.split(/[,\s]+/)
				.map((part) => part.trim())
				.filter(Boolean),
		),
	);
