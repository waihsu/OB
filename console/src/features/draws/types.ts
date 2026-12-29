import type { DrawStatus } from "@/entities/operations/types";

export const statusFilters: Array<{ label: string; value: DrawStatus | "all" }> = [
	{ label: "All", value: "all" },
	{ label: "Open", value: "open" },
	{ label: "Closed", value: "closed" },
	{ label: "Needs review", value: "result_pending_review" },
	{ label: "Resulted", value: "resulted" },
	{ label: "Settled", value: "settled" },
];
