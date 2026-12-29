export const legal = {
	legal: {
		backToSignIn: "Back to sign in",
		disclaimer:
			"This page is an operational template for controlled use. It is not legal advice and should be reviewed before any real-money public launch.",
		lastUpdated: "Last updated: {{date}}",
		privacy: {
			link: "Privacy",
			sections: [
				{
					body: "We collect account details, authentication data, wallet request details, payment proof uploads, bet activity, support messages, and technical logs needed to operate the player app.",
					title: "Information We Collect",
				},
				{
					body: "We use information to provide account access, wallet workflows, bet records, support, security monitoring, audit logs, and operational reporting.",
					title: "How We Use Information",
				},
				{
					body: "Wallet proof images and payment references are used for manual admin review. Do not upload documents or images unrelated to the requested payment review.",
					title: "Payment Proofs",
				},
				{
					body: "We keep operational records such as ledger rows, bet history, wallet requests, and audit logs for review, dispute handling, and system integrity.",
					title: "Records And Retention",
				},
				{
					body: "We do not sell personal data. We may share data with infrastructure, email, upload, and hosting providers only as needed to run the service.",
					title: "Service Providers",
				},
				{
					body: "Users can contact the operator through the support flow to ask about account data, correction, or account access issues.",
					title: "User Requests",
				},
			],
			title: "Privacy Policy",
		},
		terms: {
			link: "Terms",
			sections: [
				{
					body: "OB is currently intended for controlled demo, testing, and internal operation workflows unless the operator separately confirms a production launch.",
					title: "Service Scope",
				},
				{
					body: "You are responsible for keeping your login credentials secure and for reporting suspicious account activity to the operator.",
					title: "Account Responsibility",
				},
				{
					body: "Wallet deposits and withdrawals are handled through manual request review. Submission of a request does not guarantee approval.",
					title: "Wallet Requests",
				},
				{
					body: "Bet acceptance depends on wallet balance, draw status, configured limits, blocked numbers, and system availability.",
					title: "Bet Rules",
				},
				{
					body: "The operator may review, reject, reverse, suspend, or investigate activity that appears incorrect, abusive, duplicate, fraudulent, or outside configured rules.",
					title: "Operational Review",
				},
				{
					body: "The service may be unavailable during maintenance, infrastructure incidents, or operator review. Use of the service is at your own risk.",
					title: "Availability",
				},
			],
			title: "Terms of Service",
		},
		updatedAt: "June 18, 2026",
	},
} as const;
