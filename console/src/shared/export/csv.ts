type CsvValue = boolean | number | string | null | undefined;

const escapeCsvValue = (value: CsvValue) => {
	const text = value === null || value === undefined ? "" : String(value);
	// Excel evaluates cells starting with these characters as formulas. Prefixing
	// text with an apostrophe keeps exported notes and identifiers as data.
	const formulaSafe = /^[=+\-@]/.test(text) ? `'${text}` : text;
	const escaped = formulaSafe.replace(/"/g, '""');

	return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
};

export const downloadCsv = (
	filename: string,
	columns: string[],
	rows: CsvValue[][],
) => {
	const csv = [
		columns.map(escapeCsvValue).join(","),
		...rows.map((row) => row.map(escapeCsvValue).join(",")),
	].join("\n");
	// UTF-8 BOM makes Burmese text open correctly in desktop Excel.
	const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");

	anchor.href = url;
	anchor.download = filename;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
};
