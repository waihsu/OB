export const numberGrid = Array.from({ length: 100 }, (_, index) =>
	String(index).padStart(2, "0"),
);
