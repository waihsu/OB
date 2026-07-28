import { Pressable, Text, View } from "react-native";
import { WalletChoice, WalletField } from "./wallet-primitives";
import type { WalletRequestType } from "../types/wallet.types";
import { useLanguage } from "@/i18n/language";
import { type AppPalette } from "@/theme/tokens";

export function WalletAmountStep({ amount, balance, colors, formatAmount, minimumDeposit, onAmountChange, onTypeChange, onUseBalance, requestType }: { amount: string; balance: number; colors: AppPalette; formatAmount: (amount: number) => string; minimumDeposit: number; onAmountChange: (amount: string) => void; onTypeChange: (type: WalletRequestType) => void; onUseBalance: () => void; requestType: WalletRequestType }) {
	const { t } = useLanguage();
	const numericAmount = Number(amount || 0);
	const isWithdrawal = requestType === "withdrawal";
	return <>
		<View style={styles.typeSwitch}><WalletChoice active={!isWithdrawal} colors={colors} label={t("wallet.deposit")} onPress={() => onTypeChange("deposit")} /><WalletChoice active={isWithdrawal} colors={colors} label={t("wallet.withdraw")} onPress={() => onTypeChange("withdrawal")} /></View>
		<WalletField colors={colors} keyboardType="numeric" label={isWithdrawal ? t("wallet.amount") : t("wallet.amountMinimum", { amount: formatAmount(minimumDeposit) })} onChangeText={(value) => onAmountChange(value.replace(/[^0-9]/g, ""))} value={amount} />
		{isWithdrawal ? <Pressable onPress={onUseBalance} style={[styles.maxButton, { borderColor: colors.border }]}><Text style={[styles.maxButtonText, { color: colors.accent }]}>{t("wallet.availableBalance", { amount: formatAmount(balance) })}</Text></Pressable> : null}
		<Text style={[styles.helper, { color: numericAmount > balance && isWithdrawal ? colors.danger : colors.muted }]}>{isWithdrawal ? numericAmount > balance ? t("wallet.withdrawTooHigh") : t("wallet.withdrawHelp") : t("wallet.depositHelp", { amount: formatAmount(minimumDeposit) })}</Text>
	</>;
}

const styles = {
	typeSwitch: { flexDirection: "row", gap: 9 },
	helper: { fontSize: 12, lineHeight: 18 },
	maxButton: { alignSelf: "flex-start", borderBottomWidth: 1, paddingBottom: 4 },
	maxButtonText: { fontSize: 12, fontWeight: "800" },
} as const;
