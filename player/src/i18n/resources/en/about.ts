export const about = {
	about: {
		eyebrow: "OB 2D / 3D",
		title: "About and how to use the app",
		intro: "View open 2D and 3D rounds, place a stake, track ticket status, and manage wallet requests in one place.",
		startBetting: "Place a bet",
		guideEyebrow: "Quick guide",
		guideTitle: "How to place a ticket",
		step: "Step {{number}}",
		steps: {
			chooseDraw: { title: "Choose a round", description: "Open Place bet, choose 2D or 3D, then select an open round. Check its closing time and time remaining first." },
			chooseNumbers: { title: "Choose numbers and stake", description: "Enter your number and set the stake. Review the displayed eligibility, minimum amount, and limits." },
			reviewTicket: { title: "Review before confirming", description: "Check the selected round, number, stake, and total before submitting. After confirmation, you can find the ticket in Tickets." },
			trackTicket: { title: "Track your ticket", description: "See pending, won, lost, and cancelled states in Tickets. If cancellation is available, review the confirmation and applicable fee first." },
		},
		walletTitle: "Wallet and payment requests",
		walletDescription: "Choose deposit or withdrawal and follow the payment details shown. Check the amount, phone number, and transaction reference before submitting. You can review request status on Wallet.",
		openWallet: "Open Wallet",
		helpTitle: "Need help?",
		helpDescription: "For a payment, ticket, or account issue, message Support with the ticket number or request details when available.",
		contactSupport: "Contact Support",
	},
} as const;
