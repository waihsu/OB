import { Pressable, Text, View } from "react-native";
import { WalletChoice, WalletField } from "./wallet-primitives";
import type { WalletRequestType } from "../types/wallet.types";
import { useLanguage } from "@/i18n/language";
import { appRadius, type AppPalette } from "@/theme/tokens";

export function WalletAmountStep({ amount, balance, colors, formatAmount, minimumDeposit, onAmountChange, onTypeChange, onUseBalance, requestType }: { amount: string; balance: number; colors: AppPalette; formatAmount: (amount: number) => string; minimumDeposit: number; onAmountChange: (amount: string) => void; onTypeChange: (type: WalletRequestType) => void; onUseBalance: () => void; requestType: WalletRequestType }) {
	const { t } = useLanguage();
	const numericAmount = Number(amount || 0);
	const isWithdrawal = requestType === "withdrawal";
	return <>
		<View style={styles.typeSwitch}><WalletChoice active={!isWithdrawal} colors={colors} label={t("wallet.deposit")} onPress={() => onTypeChange("deposit")} /><WalletChoice active={isWithdrawal} colors={colors} label={t("wallet.withdraw")} onPress={() => onTypeChange("withdrawal")} /></View>
		<WalletField colors={colors} keyboardType="numeric" label={isWithdrawal ? t("wallet.amount") : t("wallet.amountMinimum", { amount: formatAmount(minimumDeposit) })} onChangeText={(value) => onAmountChange(value.replace(/[^0-9]/g, ""))} value={amount} />
		<View style={styles.quickAmounts}>
			<Text style={[styles.quickAmountsLabel, { color: colors.muted }]}>{t("wallet.quickAmount")}</Text>
			<View style={styles.quickAmountsRow}>{[1_000, 5_000, 10_000, 50_000].map((quickAmount) => <Pressable key={quickAmount} onPress={() => onAmountChange(String(quickAmount))} style={({ pressed }) => [styles.quickAmount, { backgroundColor: numericAmount === quickAmount ? colors.accentMuted : colors.surface, borderColor: numericAmount === quickAmount ? colors.accent : colors.border }, pressed && { opacity: 0.7 }]}><Text style={[styles.quickAmountText, { color: numericAmount === quickAmount ? colors.accent : colors.text }]}>{formatAmount(quickAmount)}</Text></Pressable>)}</View>
		</View>
		{isWithdrawal ? <Pressable onPress={onUseBalance} style={[styles.maxButton, { borderColor: colors.border }]}><Text style={[styles.maxButtonText, { color: colors.accent }]}>{t("wallet.availableBalance", { amount: formatAmount(balance) })}</Text></Pressable> : null}
		<Text style={[styles.helper, { color: numericAmount > balance && isWithdrawal ? colors.danger : colors.muted }]}>{isWithdrawal ? numericAmount > balance ? t("wallet.withdrawTooHigh") : t("wallet.withdrawHelp") : t("wallet.depositHelp", { amount: formatAmount(minimumDeposit) })}</Text>
	</>;
}

const styles = {
	typeSwitch: { flexDirection: "row", gap: 9 },
	quickAmounts: { gap: 8 },
	quickAmountsLabel: { fontSize: 11, fontWeight: "900", letterSpacing: 0.6, textTransform: "uppercase" },
	quickAmountsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	quickAmount: { borderRadius: appRadius.pill, borderWidth: 1, minHeight: 36, justifyContent: "center", paddingHorizontal: 13 },
	quickAmountText: { fontSize: 12, fontWeight: "900" },
	helper: { fontSize: 12, lineHeight: 18 },
	maxButton: { alignSelf: "flex-start", borderBottomWidth: 1, paddingBottom: 4 },
	maxButtonText: { fontSize: 12, fontWeight: "800" },
} as const;
