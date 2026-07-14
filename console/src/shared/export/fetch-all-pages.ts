export async function fetchAllPages<T>(fetchPage: (offset: number) => Promise<T[]>) {
	const rows: T[] = []; const size = 100;
	for (let offset = 0;; offset += size) { const page = await fetchPage(offset); rows.push(...page); if (page.length < size) return rows; }
}
