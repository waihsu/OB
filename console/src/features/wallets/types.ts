export type WalletSection = "adjust" | "ledger" | "requests";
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
