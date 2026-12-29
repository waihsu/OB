import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/app/theme";
import { Button } from "@/components/ui/button";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
	const { t } = useTranslation();
	const { theme, toggleTheme } = useTheme();
	const isDark = theme === "dark";
	const label = isDark ? t("theme.switchToLight") : t("theme.switchToDark");
	const Icon = isDark ? Sun : Moon;

	return (
		<Button
			aria-label={label}
			onClick={toggleTheme}
			size={compact ? "icon" : "sm"}
			title={label}
			type="button"
			variant="outline"
		>
			<Icon className="size-4" />
			{compact ? null : <span>{isDark ? t("theme.light") : t("theme.dark")}</span>}
		</Button>
	);
}
