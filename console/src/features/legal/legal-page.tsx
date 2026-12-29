import { Link } from "@tanstack/react-router";
import { useAdminI18n } from "@/app/admin-i18n";

type LegalPageKind = "privacy" | "terms";

const updatedAt = "June 18, 2026";

const privacySections = [
	{
		body: "The console processes admin account details, role and status changes, wallet actions, support messages, payment review data, audit logs, and operational reports.",
		title: "Information Processed",
	},
	{
		body: "Console data is used for operations, access control, customer support, wallet review, settlement, audit review, reporting, and security monitoring.",
		title: "Use Of Information",
	},
	{
		body: "Admins should not export, share, or store player information outside approved operational workflows.",
		title: "Admin Responsibility",
	},
	{
		body: "Audit logs, ledger entries, wallet requests, and bet records are retained to support review, reconciliation, and dispute handling.",
		title: "Retention",
	},
];

const termsSections = [
	{
		body: "Console access is limited to authorized operators. Roles control which actions are available inside the admin surface.",
		title: "Authorized Access",
	},
	{
		body: "Operators are responsible for accurate draw, wallet, settlement, and payment review actions. Sensitive actions are recorded in audit logs.",
		title: "Operational Actions",
	},
	{
		body: "Reports and exports are operational aids. Operators should reconcile daily wallet, ledger, bet, and payout totals before relying on them for final accounting.",
		title: "Reports And Reconciliation",
	},
	{
		body: "The operator may suspend accounts, review suspicious actions, and correct operational errors according to internal policy.",
		title: "Review And Correction",
	},
];

export function LegalPage({ kind }: { kind: LegalPageKind }) {
	const { t } = useAdminI18n();
	const isPrivacy = kind === "privacy";
	const title = t(isPrivacy ? "Privacy Policy" : "Terms of Service");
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
						{t("Back to console sign in")}
					</Link>
					<Link
						className="text-sm text-muted-foreground underline"
						to={isPrivacy ? "/terms" : "/privacy"}
					>
						{t(isPrivacy ? "Terms" : "Privacy")}
					</Link>
				</div>

				<section className="ops-card p-5">
					<div className="ops-eyebrow">OB Console</div>
					<h1 className="ops-title mt-2 font-semibold">{title}</h1>
					<p className="mt-2 text-sm text-muted-foreground">
						{t("Last updated: {{date}}", { date: updatedAt })}
					</p>
					<p className="mt-4 text-sm leading-6 text-muted-foreground">
						{t("This page is an operational template for controlled use. It is not legal advice and should be reviewed before any real-money public launch.")}
					</p>
				</section>

				<section className="ops-card divide-y divide-white/10">
					{sections.map((section) => (
						<div className="p-5" key={section.title}>
							<h2 className="text-base font-semibold">{t(section.title)}</h2>
							<p className="mt-2 text-sm leading-6 text-muted-foreground">
								{t(section.body)}
							</p>
						</div>
					))}
				</section>
			</main>
		</div>
	);
}
