import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { appRadius, type AppPalette } from "@/theme/tokens";

export function LoadingState({ colors, label = "Loading…" }: { colors: AppPalette; label?: string }) {
	return <View accessibilityLabel={label} style={styles.centered}><ActivityIndicator color={colors.accent} size="large" /><Text style={[styles.loadingText, { color: colors.muted }]}>{label}</Text></View>;
}

export function ErrorState({ colors, message, onRetry }: { colors: AppPalette; message: string; onRetry?: () => void }) {
	return <View style={[styles.error, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}><Text style={[styles.errorText, { color: colors.danger }]}>{message}</Text>{onRetry ? <Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [styles.retry, pressed && { opacity: 0.7 }]}><Text style={[styles.retryText, { color: colors.danger }]}>Try again</Text></Pressable> : null}</View>;
}

export function EmptyState({ colors, description, title }: { colors: AppPalette; description: string; title: string }) {
	return <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.emptyText, { color: colors.muted }]}>{description}</Text></View>;
}

const styles = {
	centered: { alignItems: "center", gap: 10, justifyContent: "center", minHeight: 160, padding: 24 },
	loadingText: { fontSize: 13, fontWeight: "700" },
	error: { borderRadius: appRadius.surface, borderWidth: 1, padding: 14 },
	errorText: { fontSize: 13, lineHeight: 19 },
	retry: { alignSelf: "flex-start", marginTop: 9, paddingVertical: 3 },
	retryText: { fontSize: 13, fontWeight: "900" },
	empty: { alignItems: "center", borderRadius: appRadius.card, borderStyle: "dashed", borderWidth: 1, gap: 7, padding: 30 },
	emptyTitle: { fontSize: 16, fontWeight: "900" },
	emptyText: { fontSize: 13, lineHeight: 19, textAlign: "center" },
} as const;
