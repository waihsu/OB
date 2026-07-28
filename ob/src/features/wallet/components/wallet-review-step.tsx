import { Text, View } from "react-native";
import { WalletReviewRow } from "./wallet-primitives";
import type { PaymentAccount, PaymentMethod, WalletRequestType } from "../types/wallet.types";
import { appRadius, type AppPalette } from "@/theme/tokens";
import { useLanguage } from "@/i18n/language";

export function WalletReviewStep({ accountName, colors, formatAmount, paymentMethod, phone, requestType, selectedAccount, amount }: { accountName: string; amount: number; colors: AppPalette; formatAmount: (amount: number) => string; paymentMethod: PaymentMethod; phone: string; requestType: WalletRequestType; selectedAccount?: PaymentAccount }) {
	const { t } = useLanguage();
	const isDeposit = requestType === "deposit";
	return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><WalletReviewRow colors={colors} label={t("wallet.request")} value={isDeposit ? t("wallet.deposit") : t("wallet.withdraw")} /><WalletReviewRow colors={colors} label={t("wallet.amount")} value={formatAmount(amount)} /><WalletReviewRow colors={colors} label={t("wallet.paymentMethod")} value={isDeposit ? selectedAccount?.label ?? "—" : paymentMethod === "kpay" ? "KPay" : "WavePay"} /><WalletReviewRow colors={colors} label={isDeposit ? "Sender" : t("wallet.recipient")} value={`${accountName || "—"} · ${phone || "—"}`} last /><Text style={[styles.notice, { color: colors.muted }]}>{t("wallet.reviewNotice")}</Text></View>;
}

const styles = {
	card: { borderRadius: appRadius.surface, borderWidth: 1, overflow: "hidden" },
	notice: { fontSize: 12, lineHeight: 18, padding: 14, paddingTop: 4 },
} as const;
