export type UserMetricTone = "danger" | "neutral" | "success" | "warning";

export const detailTabs = [
	"Overview",
	"Wallet",
	"Betting",
	"Ledger",
	"Audit",
] as const;

export type DetailTab = (typeof detailTabs)[number];
