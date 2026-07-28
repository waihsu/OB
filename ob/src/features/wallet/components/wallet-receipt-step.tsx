import { ActivityIndicator, Image, Pressable, Text } from "react-native";
import { appRadius, type AppPalette } from "@/theme/tokens";
import { useLanguage } from "@/i18n/language";
import type { WalletProofUpload } from "../types/wallet.types";

export function WalletReceiptStep({ colors, isUploading, onChoose, previewUri, proof }: { colors: AppPalette; isUploading: boolean; onChoose: () => void; previewUri: string | null; proof: WalletProofUpload | null }) {
	const { t } = useLanguage();
	return <>
		<Text style={[styles.helper, { color: colors.muted }]}>{t("wallet.receiptHelp")}</Text>
		<Pressable accessibilityRole="button" disabled={isUploading} onPress={onChoose} style={({ pressed }) => [styles.button, { backgroundColor: colors.surface, borderColor: proof ? colors.accent : colors.border }, (pressed || isUploading) && { opacity: 0.7 }]}>{isUploading ? <ActivityIndicator color={colors.accent} /> : previewUri ? <Image source={{ uri: previewUri }} style={styles.preview} /> : <Text style={[styles.icon, { color: colors.accent }]}>↑</Text>}<Text style={[styles.title, { color: colors.text }]}>{proof ? proof.name : t("wallet.receiptChoose")}</Text><Text style={[styles.hint, { color: colors.muted }]}>{proof ? t("wallet.receiptReplace") : t("wallet.receiptSelect")}</Text></Pressable>
	</>;
}

const styles = {
	helper: { fontSize: 12, lineHeight: 18 },
	button: { alignItems: "center", borderRadius: appRadius.surface, borderStyle: "dashed", borderWidth: 1, justifyContent: "center", minHeight: 175, overflow: "hidden", padding: 15 },
	icon: { fontSize: 28, fontWeight: "800" },
	title: { fontSize: 14, fontWeight: "900", marginTop: 8, textAlign: "center" },
	hint: { fontSize: 12, marginTop: 5, textAlign: "center" },
	preview: { borderRadius: 10, height: 112, marginBottom: 4, resizeMode: "cover", width: "100%" },
} as const;
