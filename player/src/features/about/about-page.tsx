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
		<div className="operations-page mx-auto max-w-3xl space-y-5 sm:space-y-6">
			<header className="surface-header">
				<h1 className="type-title font-semibold">{t("about.title")}</h1>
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
				<h2 className="type-title-sm font-semibold" id="about-how-title">
					{t("about.guideTitle")}
				</h2>
				<ol className="premium-card divide-y divide-border overflow-hidden">
					{steps.map(({ icon: Icon, key }, index) => (
						<li className="flex min-w-0 items-start gap-3 p-4 sm:gap-4 sm:p-5" key={key}>
							<div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
								<Icon aria-hidden="true" className="size-5" />
							</div>
							<div className="min-w-0">
								<div className="text-xs font-semibold text-primary">
									{t("about.step", { number: index + 1 })}
								</div>
								<h3 className="mt-1 font-semibold">{t(`about.steps.${key}.title`)}</h3>
								<p className="mt-1 text-base leading-7 text-muted-foreground">
									{t(`about.steps.${key}.description`)}
								</p>
							</div>
						</li>
					))}
				</ol>
			</section>

			<section className="premium-card divide-y divide-border overflow-hidden">
				<Link className="flex min-h-20 items-center gap-3 p-4 transition-colors hover:bg-accent/50 sm:p-5" to="/wallet">
					<WalletCards aria-hidden="true" className="size-5 shrink-0 text-primary" />
					<span className="min-w-0 flex-1">
						<strong className="block font-semibold">{t("about.walletTitle")}</strong>
						<span className="mt-1 block text-base leading-7 text-muted-foreground">
							{t("about.walletDescription")}
						</span>
					</span>
					<ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
				</Link>
				<Link className="flex min-h-20 items-center gap-3 p-4 transition-colors hover:bg-accent/50 sm:p-5" to="/support">
					<CircleHelp aria-hidden="true" className="size-5 shrink-0 text-primary" />
					<span className="min-w-0 flex-1">
						<strong className="block font-semibold">{t("about.helpTitle")}</strong>
						<span className="mt-1 block text-base leading-7 text-muted-foreground">
							{t("about.helpDescription")}
						</span>
					</span>
					<ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
				</Link>
			</section>
		</div>
	);
}
