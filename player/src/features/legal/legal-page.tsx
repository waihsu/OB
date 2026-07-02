import { Link } from "@tanstack/react-router";

type LegalPageKind = "privacy" | "terms";

const updatedAt = "June 18, 2026";

const privacySections = [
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
];

const termsSections = [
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
];

export function LegalPage({ kind }: { kind: LegalPageKind }) {
	const isPrivacy = kind === "privacy";
	const title = isPrivacy ? "Privacy Policy" : "Terms of Service";
	const sections = isPrivacy ? privacySections : termsSections;

	return (
		<div className="min-h-screen bg-background px-5 py-8">
			<main className="mx-auto max-w-3xl space-y-5">
				<div className="flex items-center justify-between gap-3">
					<Link
						className="text-sm text-muted-foreground underline"
						search={{ redirect: undefined }}
						to="/login"
					>
						Back to sign in
					</Link>
					<Link
						className="text-sm text-muted-foreground underline"
						to={isPrivacy ? "/terms" : "/privacy"}
					>
						{isPrivacy ? "Terms" : "Privacy"}
					</Link>
				</div>

				<section className="premium-card p-5">
					<div className="section-eyebrow">OB 2D / 3D</div>
					<h1 className="type-title mt-2 font-semibold">{title}</h1>
					<p className="mt-2 text-sm text-muted-foreground">
						Last updated: {updatedAt}
					</p>
					<p className="mt-4 text-sm leading-6 text-muted-foreground">
						This page is an operational template for controlled use. It is not
						legal advice and should be reviewed before any real-money public
						launch.
					</p>
				</section>

				<section className="premium-card divide-y divide-white/10">
					{sections.map((section) => (
						<div className="p-5" key={section.title}>
							<h2 className="text-base font-semibold">{section.title}</h2>
							<p className="mt-2 text-sm leading-6 text-muted-foreground">
								{section.body}
							</p>
						</div>
					))}
				</section>
			</main>
		</div>
	);
}
