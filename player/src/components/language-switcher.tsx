import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { supportedLanguages, type SupportedLanguage } from "@/i18n";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
	const { i18n, t } = useTranslation();
	const currentLanguage = i18n.resolvedLanguage?.startsWith("my") ? "my" : "en";
	const nextLanguage: SupportedLanguage = currentLanguage === "en" ? "my" : "en";
	const current = supportedLanguages.find(
		(language) => language.code === currentLanguage,
	);

	return (
		<Button
			aria-label={t("language.label")}
			onClick={() => void i18n.changeLanguage(nextLanguage)}
			size={compact ? "icon" : "sm"}
			title={t("language.label")}
			type="button"
			variant="outline"
		>
			<Languages className="size-4" />
			{compact ? null : <span>{current?.shortLabel ?? "EN"}</span>}
		</Button>
	);
}
