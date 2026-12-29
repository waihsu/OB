import type { WalletSection } from "../types";
import { walletSections } from "../types";
import { useAdminI18n } from "@/app/admin-i18n";

export function WalletSectionTabs({
	activeSection,
	onChange,
}: {
	activeSection: WalletSection;
	onChange: (section: WalletSection) => void;
}) {
	const { t } = useAdminI18n();
	return (
		<section className="ops-card p-2.5">
			<div aria-label={t("Wallet sections")} className="grid gap-2 lg:grid-cols-3" role="group">
				{walletSections.map((section) => (
					<button
						className={[
							"rounded-sm border px-3 py-2.5 text-left transition",
							activeSection === section.value
								? "border-primary/70 bg-primary/14 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
								: "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/9 hover:text-foreground",
						].join(" ")}
						key={section.value}
						aria-pressed={activeSection === section.value}
						onClick={() => onChange(section.value)}
						type="button"
					>
						<div className="text-sm font-semibold">{t(section.label)}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{t(section.description)}
						</div>
					</button>
				))}
			</div>
		</section>
	);
}
