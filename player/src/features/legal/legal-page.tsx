import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

type LegalPageKind = "privacy" | "terms";

type LegalSection = {
	body: string;
	title: string;
};

export function LegalPage({ kind }: { kind: LegalPageKind }) {
	const { t } = useTranslation();
	const isPrivacy = kind === "privacy";
	const title = t(isPrivacy ? "legal.privacy.title" : "legal.terms.title");
	const sections = t(
		isPrivacy ? "legal.privacy.sections" : "legal.terms.sections",
		{ returnObjects: true },
	) as LegalSection[];

	return (
		<div className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
			<main className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
				<div className="flex items-center justify-between gap-3">
					<Link
						className="text-sm text-muted-foreground underline"
						search={{ redirect: undefined }}
						to="/login"
					>
						{t("legal.backToSignIn")}
					</Link>
					<Link
						className="text-sm text-muted-foreground underline"
						to={isPrivacy ? "/terms" : "/privacy"}
					>
						{t(isPrivacy ? "legal.terms.link" : "legal.privacy.link")}
					</Link>
				</div>

				<section className="premium-card p-5 sm:p-6">
					<h1 className="type-title font-semibold">{title}</h1>
					<p className="mt-2 text-sm text-muted-foreground">
						{t("legal.lastUpdated", { date: t("legal.updatedAt") })}
					</p>
					<p className="mt-4 text-base leading-7 text-muted-foreground">
						{t("legal.disclaimer")}
					</p>
				</section>

				<section className="premium-card divide-y divide-border">
					{sections.map((section) => (
						<div className="p-5 sm:p-6" key={section.title}>
							<h2 className="text-base font-semibold">{section.title}</h2>
							<p className="mt-2 text-base leading-7 text-muted-foreground">
								{section.body}
							</p>
						</div>
					))}
				</section>
			</main>
		</div>
	);
}
