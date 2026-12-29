import { Pressable, Text, View } from "react-native";
import { TWO_D_PATTERNS, type TwoDPatternKind } from "shared";
import { appRadius, type AppPalette } from "@/theme/tokens";
import { twoDMethodHints, twoDMethodLabels } from "../constants/two-d-methods";

export function TwoDMethodGrid({ colors, disabled, onSelect, selected }: { colors: AppPalette; disabled: boolean; onSelect: (method: TwoDPatternKind) => void; selected: TwoDPatternKind }) {
	return <View style={styles.grid}>{TWO_D_PATTERNS.map((method) => <Pressable disabled={disabled} key={method.kind} onPress={() => onSelect(method.kind)} style={({ pressed }) => [styles.option, { backgroundColor: selected === method.kind ? colors.accentMuted : colors.surface, borderColor: selected === method.kind ? colors.accent : colors.border }, (disabled || pressed) && { opacity: 0.45 }]}><Text style={[styles.title, { color: selected === method.kind ? colors.accent : colors.text }]}>{twoDMethodLabels[method.kind]}</Text><Text numberOfLines={1} style={[styles.hint, { color: colors.muted }]}>{twoDMethodHints[method.kind]}</Text></Pressable>)}</View>;
}

const styles = {
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	option: { borderRadius: appRadius.control, borderWidth: 1, minHeight: 58, padding: 9, width: "31%" },
	title: { fontSize: 13, fontWeight: "900" },
	hint: { fontSize: 9, marginTop: 4 },
} as const;
