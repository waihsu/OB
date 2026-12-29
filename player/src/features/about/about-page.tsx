import {
	ArrowRight,
	CircleHelp,
	Clock3,
	ReceiptText,
	ShieldCheck,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

const steps = [
	{ icon: Clock3, key: "chooseDraw" },
	{ icon: ReceiptText, key: "chooseNumbers" },
	{ icon: ShieldCheck, key: "reviewTicket" },
	{ icon: WalletCards, key: "trackTicket" },
] as const;

export function AboutPage() {
	const { t } = useTranslation();

	return (
		<div className="operations-page space-y-5 sm:space-y-6">
			<header className="surface-header">
				<div className="ops-eyebrow">{t("about.eyebrow")}</div>
				<h1 className="type-title mt-2 font-semibold">{t("about.title")}</h1>
				<p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
					{t("about.intro")}
				</p>
				<Button asChild className="mt-5">
					<Link className="inline-flex items-center gap-2" to="/bet">
					{t("about.startBetting")}
					<ArrowRight aria-hidden="true" className="size-4" />
					</Link>
				</Button>
			</header>

			<section aria-labelledby="about-how-title" className="space-y-3">
				<div>
					<div className="ops-eyebrow">{t("about.guideEyebrow")}</div>
					<h2 className="type-title-sm mt-1 font-semibold" id="about-how-title">
						{t("about.guideTitle")}
					</h2>
				</div>
				<ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
					{steps.map(({ icon: Icon, key }, index) => (
						<li className="premium-card min-w-0 p-4 sm:p-5" key={key}>
							<div className="flex size-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
								<Icon aria-hidden="true" className="size-5" />
							</div>
							<div className="mt-4 text-xs font-semibold text-primary">
								{t("about.step", { number: index + 1 })}
							</div>
							<h3 className="mt-1 font-semibold">{t(`about.steps.${key}.title`)}</h3>
							<p className="mt-2 text-sm leading-6 text-muted-foreground">
								{t(`about.steps.${key}.description`)}
							</p>
						</li>
					))}
				</ol>
			</section>

			<section className="grid gap-3 lg:grid-cols-2">
				<div className="premium-card p-4 sm:p-5">
					<h2 className="font-semibold">{t("about.walletTitle")}</h2>
					<p className="mt-2 text-sm leading-6 text-muted-foreground">
						{t("about.walletDescription")}
					</p>
					<Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" to="/wallet">
						{t("about.openWallet")}
						<ArrowRight aria-hidden="true" className="size-4" />
					</Link>
				</div>
				<div className="premium-card p-4 sm:p-5">
					<div className="flex items-center gap-2">
						<CircleHelp aria-hidden="true" className="size-5 text-primary" />
						<h2 className="font-semibold">{t("about.helpTitle")}</h2>
					</div>
					<p className="mt-2 text-sm leading-6 text-muted-foreground">
						{t("about.helpDescription")}
					</p>
					<Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" to="/support">
						{t("about.contactSupport")}
						<ArrowRight aria-hidden="true" className="size-4" />
					</Link>
				</div>
			</section>
		</div>
	);
}
