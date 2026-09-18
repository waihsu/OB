import { useRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useLanguage } from "@/i18n/language";
import { appRadius, type AppPalette } from "@/theme/tokens";

export function ThreeDNumberEntry({ canAdd, colors, disabled, onAdd, onChange, value }: { canAdd: boolean; colors: AppPalette; disabled: boolean; onAdd: () => void; onChange: (value: string) => void; value: string }) {
	const { t } = useLanguage();
	const inputRef = useRef<TextInput>(null);
	const digits = value.padEnd(3, " ").slice(0, 3).split("");
	const focusInput = () => {
		if (!disabled) inputRef.current?.focus();
	};

	return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
		<View style={styles.header}><View><Text style={[styles.eyebrow, { color: colors.accent }]}>{t("bet.threeDExact")}</Text><Text style={[styles.title, { color: colors.text }]}>{t("bet.threeDTitle")}</Text></View><View style={[styles.rangePill, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900" }}>000–999</Text></View></View>
		<Text style={[styles.hint, { color: colors.muted }]}>{t("bet.threeDExactHint")}</Text>
		<Pressable accessibilityLabel={t("bet.enterThreeDigits")} accessibilityRole="button" disabled={disabled} onPress={focusInput} style={({ pressed }) => [styles.digits, pressed && { opacity: 0.72 }, disabled && { opacity: 0.45 }]}>
			{digits.map((digit, index) => <View key={`digit-${index}`} style={[styles.digitSlot, { backgroundColor: value.length > index ? colors.card : colors.input, borderColor: value.length === index ? colors.accent : colors.border }]}><Text style={[styles.digit, { color: value.length > index ? colors.text : colors.textSubtle }]}>{digit.trim() || "—"}</Text></View>)}
			<TextInput accessibilityLabel={t("bet.enterThreeDigits")} caretHidden editable={!disabled} keyboardType="number-pad" maxLength={3} onChangeText={(next) => onChange(next.replace(/\D/g, "").slice(0, 3))} onSubmitEditing={() => { if (canAdd) onAdd(); }} ref={inputRef} style={styles.hiddenInput} value={value} />
		</Pressable>
		<View style={styles.actions}><Pressable accessibilityRole="button" disabled={!value || disabled} onPress={() => onChange("")} style={({ pressed }) => [styles.clearButton, { borderColor: colors.border, opacity: pressed || !value || disabled ? 0.45 : 1 }]}><Text style={{ color: colors.mutedStrong, fontSize: 12, fontWeight: "900" }}>{t("bet.clear")}</Text></Pressable><Pressable accessibilityRole="button" disabled={!canAdd || disabled} onPress={onAdd} style={({ pressed }) => [styles.addButton, { backgroundColor: colors.accent, opacity: pressed || !canAdd || disabled ? 0.45 : 1 }]}><Text style={{ color: colors.textOnAccent, fontSize: 13, fontWeight: "900" }}>{t("bet.addToSlip")}</Text></Pressable></View>
	</View>;
}

const styles = {
	card: { borderRadius: appRadius.surface, borderWidth: 1, gap: 12, padding: 14 },
	header: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" as const },
	eyebrow: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.9 },
	title: { fontSize: 16, fontWeight: "900" as const, marginTop: 3 },
	rangePill: { borderRadius: appRadius.pill, paddingHorizontal: 10, paddingVertical: 7 },
	hint: { fontSize: 12, lineHeight: 18 },
	digits: { flexDirection: "row" as const, gap: 9, justifyContent: "center" as const, position: "relative" as const },
	digitSlot: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, height: 74, justifyContent: "center" as const, width: "29%" },
	digit: { fontSize: 37, fontWeight: "900" as const, letterSpacing: -1 },
	hiddenInput: { height: 1, left: 0, opacity: 0.01, position: "absolute" as const, top: 0, width: 1 },
	actions: { flexDirection: "row" as const, gap: 9 },
	clearButton: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, flex: 1, justifyContent: "center" as const, minHeight: 45 },
	addButton: { alignItems: "center" as const, borderRadius: appRadius.control, flex: 2, justifyContent: "center" as const, minHeight: 45 },
} as const;
