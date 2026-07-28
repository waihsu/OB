import { Pressable, Text, View } from "react-native";
import { useLanguage } from "@/i18n/language";
import { appRadius, useAppTheme } from "@/theme/tokens";

export function LanguageToggle() {
	const colors = useAppTheme();
	const { language, setLanguage } = useLanguage();
	const nextLanguage = language === "en" ? "my" : "en";

	return <Pressable accessibilityLabel={`Switch language to ${nextLanguage === "en" ? "English" : "Myanmar"}`} onPress={() => setLanguage(nextLanguage)} style={({ pressed }) => [styles.control, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { opacity: 0.7 }]}>
		<View style={[styles.active, { backgroundColor: colors.accentMuted }]}><Text style={[styles.activeText, { color: colors.accent }]}>{language === "en" ? "EN" : "မြန်"}</Text></View>
		<Text style={[styles.nextText, { color: colors.mutedStrong }]}>{nextLanguage === "en" ? "EN" : "မြန်"}</Text>
	</Pressable>;
}

const styles = {
	control: { alignItems: "center" as const, borderRadius: appRadius.pill, borderWidth: 1, flexDirection: "row" as const, gap: 4, minHeight: 36, paddingHorizontal: 4 },
	active: { alignItems: "center" as const, borderRadius: appRadius.pill, justifyContent: "center" as const, minHeight: 28, minWidth: 31, paddingHorizontal: 5 },
	activeText: { fontSize: 10, fontWeight: "900" as const },
	nextText: { fontSize: 10, fontWeight: "900" as const, paddingHorizontal: 3 },
} as const;
