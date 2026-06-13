export type WalletSection = "accounts" | "adjust" | "ledger" | "requests";
export type WalletReviewDecision = "approve" | "reject";

export const walletSections: Array<{
	description: string;
	label: string;
	value: WalletSection;
}> = [
	{
		description: "Approve deposits and withdrawals",
		label: "Requests",
		value: "requests",
	},
	{
		description: "Manage player-facing payment numbers",
		label: "Payment accounts",
		value: "accounts",
	},
	{
		description: "Manual credit and debit tools",
		label: "Adjust wallet",
		value: "adjust",
	},
	{
		description: "Review balance movements",
		label: "Ledger",
		value: "ledger",
	},
];
