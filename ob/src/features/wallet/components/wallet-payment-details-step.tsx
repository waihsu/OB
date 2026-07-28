import { Pressable, Text, View } from "react-native";
import { WalletChoice, WalletField } from "./wallet-primitives";
import type { PaymentAccount, PaymentMethod, WalletRequestType } from "../types/wallet.types";
import { appRadius, type AppPalette } from "@/theme/tokens";
import { useLanguage } from "@/i18n/language";

export function WalletPaymentDetailsStep({ accountName, accounts, colors, enabledMethods, note, onAccountNameChange, onPaymentAccountChange, onPaymentMethodChange, onNoteChange, onPhoneChange, onReferenceChange, paymentMethod, phone, reference, requestType, selectedAccount }: { accountName: string; accounts: PaymentAccount[]; colors: AppPalette; enabledMethods: PaymentMethod[]; note: string; onAccountNameChange: (value: string) => void; onPaymentAccountChange: (accountId: string) => void; onPaymentMethodChange: (method: PaymentMethod) => void; onNoteChange: (value: string) => void; onPhoneChange: (value: string) => void; onReferenceChange: (value: string) => void; paymentMethod: PaymentMethod; phone: string; reference: string; requestType: WalletRequestType; selectedAccount?: PaymentAccount }) {
	const { t } = useLanguage();
	const isDeposit = requestType === "deposit";
	if (!isDeposit) return <>
		<Text style={[styles.helper, { color: colors.muted }]}>{t("wallet.payoutHelp")}</Text>
		<View style={styles.typeSwitch}>{(["kpay", "wavepay"] as const).map((method) => <WalletChoice key={method} active={paymentMethod === method} colors={colors} disabled={!enabledMethods.includes(method)} label={method === "kpay" ? "KPay" : "WavePay"} onPress={() => onPaymentMethodChange(method)} />)}</View>
		<WalletField colors={colors} label={t("wallet.recipientAccount")} onChangeText={onAccountNameChange} value={accountName} />
		<WalletField colors={colors} keyboardType="phone-pad" label={t("wallet.recipientPhone")} onChangeText={onPhoneChange} value={phone} />
		<WalletField colors={colors} label={t("wallet.note")} multiline onChangeText={onNoteChange} value={note} />
	</>;

	return <>
		<Text style={[styles.helper, { color: colors.muted }]}>{t("wallet.depositDetailsHelp")}</Text>
		<View style={styles.methodGrid}>{accounts.map((account) => <Pressable key={account.id} onPress={() => onPaymentAccountChange(account.id)} style={[styles.accountOption, { backgroundColor: selectedAccount?.id === account.id ? colors.accentMuted : colors.surface, borderColor: selectedAccount?.id === account.id ? colors.accent : colors.border }]}><Text style={[styles.accountLabel, { color: colors.text }]}>{account.label}</Text><Text style={[styles.accountText, { color: colors.muted }]}>{account.accountName} · {account.phone}</Text></Pressable>)}</View>
		{selectedAccount ? <View style={[styles.instructionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.instructionTitle, { color: colors.text }]}>{t("wallet.sendTo", { name: selectedAccount.accountName })}</Text><Text style={[styles.instructionText, { color: colors.muted }]}>{selectedAccount.phone}{selectedAccount.instructions ? `\n${selectedAccount.instructions}` : ""}</Text></View> : <Text style={[styles.helper, { color: colors.danger }]}>{t("wallet.noPaymentAccount")}</Text>}
		<WalletField colors={colors} label={t("wallet.accountName")} onChangeText={onAccountNameChange} value={accountName} />
		<WalletField colors={colors} keyboardType="phone-pad" label={t("wallet.phone")} onChangeText={onPhoneChange} value={phone} />
		<WalletField colors={colors} keyboardType="numeric" label={t("wallet.transactionLastSix")} maxLength={6} onChangeText={(value) => onReferenceChange(value.replace(/[^0-9]/g, ""))} value={reference} />
		<WalletField colors={colors} label={t("wallet.note")} multiline onChangeText={onNoteChange} value={note} />
	</>;
}

const styles = {
	helper: { fontSize: 12, lineHeight: 18 },
	typeSwitch: { flexDirection: "row", gap: 9 },
	methodGrid: { gap: 9 },
	accountOption: { borderRadius: appRadius.control, borderWidth: 1, gap: 4, padding: 13 },
	accountLabel: { fontSize: 14, fontWeight: "900" },
	accountText: { fontSize: 12 },
	instructionCard: { borderRadius: appRadius.control, borderWidth: 1, padding: 13 },
	instructionTitle: { fontSize: 13, fontWeight: "900" },
	instructionText: { fontSize: 12, lineHeight: 18, marginTop: 5 },
} as const;
