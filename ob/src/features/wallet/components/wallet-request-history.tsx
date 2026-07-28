import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { WalletStatus } from "./wallet-primitives";
import type { WalletRequest } from "../types/wallet.types";
import { appRadius, type AppPalette } from "@/theme/tokens";
import { useLanguage } from "@/i18n/language";

export function WalletRequestHistory({ cancelingRequestId, colors, formatAmount, formatWhen, isLoading, onCancel, onViewAll, requests }: { cancelingRequestId: string | null; colors: AppPalette; formatAmount: (amount: number) => string; formatWhen: (value: string) => string; isLoading: boolean; onCancel: (request: WalletRequest) => void; onViewAll?: () => void; requests: WalletRequest[] }) {
	const { t } = useLanguage();
	return <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.header}><Text style={[styles.title, { color: colors.text }]}>{t("wallet.requestHistory")}</Text>{onViewAll ? <Pressable accessibilityLabel={t("wallet.viewAll")} onPress={onViewAll}><Text style={[styles.viewAll, { color: colors.accent }]}>{t("wallet.viewAll")}</Text></Pressable> : null}</View>{isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : requests.length === 0 ? <Text style={[styles.empty, { color: colors.muted }]}>{t("wallet.emptyRequests")}</Text> : requests.map((request) => <View key={request.id} style={[styles.row, { borderTopColor: colors.border }]}><View style={{ flex: 1 }}><View style={styles.meta}><Text style={[styles.kind, { color: colors.text }]}>{request.type === "deposit" ? t("wallet.deposit") : t("wallet.withdraw")}</Text><WalletStatus colors={colors} status={request.status} /></View><Text style={[styles.detail, { color: colors.muted }]}>{request.paymentMethod === "kpay" ? "KPay" : request.paymentMethod === "wavepay" ? "WavePay" : "Cash"} · {formatWhen(request.createdAt)}</Text>{request.reviewNote ? <Text style={[styles.detail, { color: colors.muted }]}>{request.reviewNote}</Text> : null}</View><View style={{ alignItems: "flex-end", gap: 9 }}><Text style={[styles.amount, { color: colors.text }]}>{formatAmount(request.amount)}</Text>{request.status === "pending" ? <Pressable disabled={cancelingRequestId === request.id} onPress={() => onCancel(request)}><Text style={[styles.cancel, { color: colors.danger, opacity: cancelingRequestId === request.id ? 0.5 : 1 }]}>{cancelingRequestId === request.id ? t("wallet.cancelling") : t("wallet.cancel")}</Text></Pressable> : null}</View></View>)}</View>;
}

const styles = {
	section: { borderRadius: appRadius.card, borderWidth: 1, padding: 16 },
	header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 5 },
	title: { fontSize: 18, fontWeight: "900", marginBottom: 5 },
	viewAll: { fontSize: 12, fontWeight: "900" },
	empty: { fontSize: 13, paddingVertical: 18, textAlign: "center" },
	row: { alignItems: "center", borderTopWidth: 1, flexDirection: "row", gap: 12, justifyContent: "space-between", paddingVertical: 14 },
	meta: { alignItems: "center", flexDirection: "row", gap: 8 },
	kind: { fontSize: 14, fontWeight: "900" },
	detail: { fontSize: 12, marginTop: 4 },
	amount: { fontSize: 15, fontWeight: "900" },
	cancel: { fontSize: 12, fontWeight: "800" },
} as const;
