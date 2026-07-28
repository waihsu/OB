import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { WalletLedgerRow } from "./wallet-primitives";
import type { LedgerEntry } from "../types/wallet.types";
import { appRadius, type AppPalette } from "@/theme/tokens";
import { useLanguage } from "@/i18n/language";

export function WalletActivityList({ colors, entries, formatAmount, formatWhen, isLoading, onViewAll }: { colors: AppPalette; entries: LedgerEntry[]; formatAmount: (amount: number) => string; formatWhen: (value: string) => string; isLoading: boolean; onViewAll?: () => void }) {
	const { t } = useLanguage();
	return <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.header}><Text style={[styles.title, { color: colors.text }]}>{t("wallet.activity")}</Text>{onViewAll ? <Pressable accessibilityLabel={t("wallet.viewAll")} onPress={onViewAll}><Text style={[styles.viewAll, { color: colors.accent }]}>{t("wallet.viewAll")}</Text></Pressable> : null}</View><Text style={[styles.description, { color: colors.muted }]}>{t("wallet.activityDescription")}</Text>{isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : entries.length === 0 ? <Text style={[styles.empty, { color: colors.muted }]}>{t("wallet.emptyActivity")}</Text> : entries.map((entry) => <WalletLedgerRow colors={colors} entry={entry} formatAmount={formatAmount} formatWhen={formatWhen} key={entry.id} />)}</View>;
}

const styles = {
	section: { borderRadius: appRadius.card, borderWidth: 1, padding: 16 },
	header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 5 },
	title: { fontSize: 18, fontWeight: "900", marginBottom: 5 },
	viewAll: { fontSize: 12, fontWeight: "900" },
	description: { fontSize: 12, lineHeight: 18, marginBottom: 4 },
	empty: { fontSize: 13, paddingVertical: 18, textAlign: "center" },
} as const;
