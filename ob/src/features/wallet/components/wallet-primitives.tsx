import { type ComponentProps } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { appRadius, useAppTheme } from "@/theme/tokens";
import { useLanguage } from "@/i18n/language";
import type { LedgerEntry, WalletRequest } from "../types/wallet.types";

type AppColors = ReturnType<typeof useAppTheme>;

export function WalletChoice({ active, colors, disabled = false, label, onPress }: { active: boolean; colors: AppColors; disabled?: boolean; label: string; onPress: () => void }) {
	return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.choice, { backgroundColor: active ? colors.accentMuted : colors.surface, borderColor: active ? colors.accent : colors.border }, (disabled || pressed) && { opacity: 0.45 }]}><Text style={[styles.choiceText, { color: active ? colors.accent : colors.text }]}>{label}</Text></Pressable>;
}

export function WalletField({ colors, label, ...props }: { colors: AppColors; label: string } & ComponentProps<typeof TextInput>) {
	return <View style={styles.field}><Text style={[styles.fieldLabel, { color: colors.text }]}>{label}</Text><TextInput placeholderTextColor={colors.textSubtle} style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} {...props} /></View>;
}

export function WalletReviewRow({ colors, label, last = false, value }: { colors: AppColors; label: string; last?: boolean; value: string }) {
	return <View style={[styles.reviewRow, !last && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}><Text style={[styles.reviewLabel, { color: colors.muted }]}>{label}</Text><Text style={[styles.reviewValue, { color: colors.text }]}>{value}</Text></View>;
}

export function WalletStatus({ colors, status }: { colors: AppColors; status: WalletRequest["status"] }) {
	const { t } = useLanguage();
	const color = status === "approved" ? colors.accent : status === "pending" ? colors.mutedStrong : status === "rejected" ? colors.danger : colors.textSubtle;
	return <View style={[styles.status, { backgroundColor: status === "approved" ? colors.accentMuted : colors.surface }]}><Text style={[styles.statusText, { color }]}>{t(`wallet.status.${status}`)}</Text></View>;
}

export function WalletLedgerRow({ colors, entry, formatAmount, formatWhen }: { colors: AppColors; entry: LedgerEntry; formatAmount: (amount: number) => string; formatWhen: (value: string) => string }) {
	const { t } = useLanguage();
	const label = t({
		bet_debit: "wallet.betStake",
		bet_refund: "wallet.betRefund",
		manual_credit: "wallet.manualCredit",
		manual_debit: "wallet.manualDebit",
		settlement_credit: "wallet.settlementCredit",
	}[entry.type]);
	const isCredit = entry.amount > 0;
	return <View style={[styles.activityRow, { borderTopColor: colors.border }]}>
		<View style={[styles.activityIcon, { backgroundColor: isCredit ? colors.accentMuted : colors.surface }]}><Text style={{ color: isCredit ? colors.accent : colors.mutedStrong, fontSize: 16, fontWeight: "900" }}>{isCredit ? "+" : "−"}</Text></View>
		<View style={{ flex: 1, minWidth: 0 }}><Text style={[styles.requestKind, { color: colors.text }]}>{label}</Text><Text numberOfLines={1} style={[styles.requestDetail, { color: colors.muted }]}>{formatWhen(entry.createdAt)}{entry.note ? ` · ${entry.note}` : ""}</Text></View>
		<View style={{ alignItems: "flex-end" }}><Text style={[styles.requestAmount, { color: isCredit ? colors.accent : colors.text }]}>{isCredit ? "+" : "−"}{formatAmount(Math.abs(entry.amount))}</Text><Text style={[styles.balanceAfter, { color: colors.muted }]}>{t("wallet.balanceAfter", { amount: formatAmount(entry.balanceAfter) })}</Text></View>
	</View>;
}

const styles = {
	choice: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flex: 1, justifyContent: "center", minHeight: 48, paddingHorizontal: 8 },
	choiceText: { fontSize: 14, fontWeight: "900" },
	field: { gap: 7 },
	fieldLabel: { fontSize: 13, fontWeight: "800" },
	input: { borderRadius: appRadius.control, borderWidth: 1, fontSize: 15, minHeight: 50, paddingHorizontal: 13, paddingVertical: 11 },
	reviewRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 13 },
	reviewLabel: { fontSize: 12 },
	reviewValue: { flexShrink: 1, fontSize: 13, fontWeight: "900", marginLeft: 18, textAlign: "right" },
	status: { borderRadius: appRadius.pill, paddingHorizontal: 8, paddingVertical: 4 },
	statusText: { fontSize: 9, fontWeight: "900", textTransform: "uppercase" },
	activityRow: { alignItems: "center", borderTopWidth: 1, flexDirection: "row", gap: 10, paddingVertical: 13 },
	activityIcon: { alignItems: "center", borderRadius: 12, height: 34, justifyContent: "center", width: 34 },
	requestKind: { fontSize: 14, fontWeight: "900" },
	requestDetail: { fontSize: 12, marginTop: 4 },
	requestAmount: { fontSize: 15, fontWeight: "900" },
	balanceAfter: { fontSize: 10, marginTop: 3 },
} as const;
