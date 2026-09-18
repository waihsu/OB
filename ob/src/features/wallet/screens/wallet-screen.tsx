import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { type Href, router } from "expo-router";
import { useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useWalletOverviewQuery, useWalletRealtime, useWalletRequestMutations } from "@/features/wallet/hooks/use-wallet";
import type {
	PaymentAccount,
	PaymentMethod,
	WalletProofUpload,
	WalletRequest,
	WalletRequestType,
} from "@/features/wallet/types/wallet.types";
import { WalletAmountStep } from "@/features/wallet/components/wallet-amount-step";
import { WalletReviewStep } from "@/features/wallet/components/wallet-review-step";
import { WalletReceiptStep } from "@/features/wallet/components/wallet-receipt-step";
import { WalletPaymentDetailsStep } from "@/features/wallet/components/wallet-payment-details-step";
import { WalletRequestHistory } from "@/features/wallet/components/wallet-request-history";
import { WalletActivityList } from "@/features/wallet/components/wallet-activity-list";
import { useLanguage } from "@/i18n/language";
import { appRadius, useAppTheme } from "@/theme/tokens";

const minimumDeposit = 1_000;
// This feature owns its UI, queries, mutations, and wallet-specific types.
const emptyAccounts: PaymentAccount[] = [];
const formatAmount = (amount: number) => new Intl.NumberFormat("en-US").format(amount);
const formatWhen = (value: string) =>
	new Intl.DateTimeFormat("en-GB", {
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		month: "short",
	}).format(new Date(value));

export default function WalletScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const walletQuery = useWalletOverviewQuery();
	const { cancelRequest, submitRequest, uploadProof } = useWalletRequestMutations();
	useWalletRealtime();
	const dashboard = walletQuery.data?.dashboard ?? null;
	const accounts = walletQuery.data?.accounts ?? emptyAccounts;
	const requests = walletQuery.data?.requests ?? [];
	const ledger = walletQuery.data?.ledger ?? [];
	const [type, setType] = useState<WalletRequestType>("deposit");
	const [stepIndex, setStepIndex] = useState(0);
	const [amount, setAmount] = useState("1000");
	const [paymentAccountId, setPaymentAccountId] = useState("");
	const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("kpay");
	const [accountName, setAccountName] = useState("");
	const [phone, setPhone] = useState("");
	const [reference, setReference] = useState("");
	const [note, setNote] = useState("");
	const [proof, setProof] = useState<WalletProofUpload | null>(null);
	const [proofPreview, setProofPreview] = useState<string | null>(null);
	const [localError, setLocalError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	const readyAccounts = useMemo(
		() => accounts.filter((account) => account.enabled && Boolean(account.accountName) && Boolean(account.phone)),
		[accounts],
	);
	const selectedAccount = readyAccounts.find((account) => account.id === paymentAccountId) ?? readyAccounts[0];
	const enabledMethods = useMemo(
		() => Array.from(new Set(readyAccounts.map((account) => account.method))),
		[readyAccounts],
	);
	const selectedPaymentMethod = enabledMethods.includes(paymentMethod) ? paymentMethod : enabledMethods[0] ?? paymentMethod;
	const balance = dashboard?.player?.walletBalance ?? 0;
	const numericAmount = Number(amount || 0);
	const steps = type === "deposit" ? [t("wallet.amount"), t("wallet.details"), t("wallet.receipt"), t("wallet.review")] : [t("wallet.amount"), t("wallet.payoutDetails"), t("wallet.review")];
	const step = steps[stepIndex] ?? steps[0];
	const isUploading = uploadProof.isPending;
	const isSubmitting = submitRequest.isPending;
	const cancelingRequestId = cancelRequest.isPending ? cancelRequest.variables ?? null : null;
	const isBusy = isSubmitting || isUploading;
	const amountReady = numericAmount > 0 && (type === "withdrawal" ? numericAmount <= balance : numericAmount >= minimumDeposit);
	const detailsReady = type === "deposit"
		? Boolean(selectedAccount && accountName.trim() && phone.trim() && /^\d{6}$/.test(reference))
		: Boolean(enabledMethods.includes(selectedPaymentMethod) && accountName.trim() && phone.trim());
	const canContinue = stepIndex === 0
		? amountReady
		: stepIndex === 1
			? detailsReady
			: type === "deposit" && stepIndex === 2
				? Boolean(proof)
				: canSubmit(type, numericAmount, balance, selectedAccount, accountName, phone, reference, proof, enabledMethods, selectedPaymentMethod);
	const error = localError ?? (walletQuery.error instanceof Error ? walletQuery.error.message : null);

	const resetForm = () => {
		setType("deposit");
		setStepIndex(0);
		setAmount("1000");
		setAccountName("");
		setPhone("");
		setReference("");
		setNote("");
		setProof(null);
		setProofPreview(null);
	};

	const chooseProof = async () => {
		try {
			setLocalError(null);
			const result = await ImagePicker.launchImageLibraryAsync({
				allowsEditing: false,
				mediaTypes: ["images"],
				quality: 0.8,
			});
			if (result.canceled || !result.assets[0]) return;

			const asset = result.assets[0];
			const mimeType = asset.mimeType ?? "image/jpeg";
			if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
				setLocalError("Use a JPG, PNG, or WebP screenshot for the receipt.");
				return;
			}
			const receiptFile = new File(asset.uri);
			if (receiptFile.size <= 0) {
				setLocalError("The selected receipt could not be read. Choose the image again.");
				return;
			}
			if (receiptFile.size > 4 * 1024 * 1024) {
				setLocalError("The receipt must be 4MB or smaller.");
				return;
			}

			const uploaded = await uploadProof.mutateAsync({ mimeType, uri: asset.uri });
			setProof(uploaded);
			setProofPreview(asset.uri);
		} catch (caught) {
			setLocalError(caught instanceof Error ? `Receipt upload failed: ${caught.message}` : "Receipt upload failed.");
		}
	};

	const submit = async () => {
		if (!canSubmit(type, numericAmount, balance, selectedAccount, accountName, phone, reference, proof, enabledMethods, selectedPaymentMethod)) return;
		setLocalError(null);
		setSuccess(null);
		try {
			await submitRequest.mutateAsync({
					amount: numericAmount,
					idempotencyKey: `ob-mobile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
					note: note.trim() || undefined,
					paymentAccountId: type === "deposit" ? selectedAccount?.id : undefined,
					paymentMethod: type === "deposit" ? selectedAccount?.method : selectedPaymentMethod,
					paymentProofKey: type === "deposit" ? proof?.key : undefined,
					paymentReference: type === "deposit" ? reference : undefined,
					senderAccountName: accountName.trim(),
					senderPhone: phone.trim(),
					type,
			});
			setSuccess(t(type === "deposit" ? "wallet.depositSubmitted" : "wallet.withdrawalSubmitted"));
			resetForm();
		} catch (caught) {
			setLocalError(caught instanceof Error ? caught.message : "Unable to submit your request.");
		}
	};

	const requestCancel = (request: WalletRequest) => {
		Alert.alert("Cancel this request?", `The ${formatAmount(request.amount)} ${request.type} request will not be reviewed.`, [
			{ style: "cancel", text: "Keep request" },
			{
				style: "destructive",
				text: "Cancel request",
				onPress: () => {
					void (async () => {
						try {
							await cancelRequest.mutateAsync(request.id);
						} catch (caught) {
							setLocalError(caught instanceof Error ? caught.message : "Unable to cancel this request.");
						}
					})();
				},
			},
		]);
	};

	return (
		<SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
			<ScrollView
				contentContainerStyle={styles.content}
				keyboardShouldPersistTaps="handled"
				refreshControl={<RefreshControl onRefresh={() => void walletQuery.refetch()} refreshing={walletQuery.isRefetching} tintColor={colors.accent} />}
			>
				<View style={styles.heading}>
					<View style={styles.headingCopy}><Text style={[styles.eyebrow, { color: colors.accent }]}>WALLET DESK</Text><Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{t("wallet.depositOrWithdraw")}</Text><Text style={[styles.subtitle, { color: colors.muted }]}>{t("wallet.subtitle")}</Text></View>
					<View style={[styles.balanceBadge, { backgroundColor: colors.accentMuted }]}><Text style={[styles.balanceBadgeLabel, { color: colors.accent }]}>{t("wallet.available")}</Text><Text style={[styles.balanceBadgeValue, { color: colors.text }]}>{formatAmount(balance)}</Text></View>
				</View>

				<View style={[styles.wizard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<View style={styles.wizardHeader}>
						<Text style={[styles.stepProgress, { color: colors.accent }]}>{t("wallet.stepProgress", { current: stepIndex + 1, total: steps.length, step })}</Text>
						<View style={styles.stepper}>{steps.map((label, index) => <View key={label} style={styles.stepItem}><View style={[styles.stepCircle, { backgroundColor: index <= stepIndex ? colors.accent : colors.surface, borderColor: index <= stepIndex ? colors.accent : colors.border }]}><Text style={[styles.stepText, { color: index <= stepIndex ? colors.textOnAccent : colors.textSubtle }]}>{index < stepIndex ? "✓" : index + 1}</Text></View><Text numberOfLines={1} style={[styles.stepLabel, { color: index === stepIndex ? colors.text : colors.textSubtle }]}>{label}</Text></View>)}</View>
					</View>

					<View style={styles.body}>
						<Text style={[styles.sectionTitle, { color: colors.text }]}>{step}</Text>
						{stepIndex === 0 ? <WalletAmountStep amount={amount} balance={balance} colors={colors} formatAmount={formatAmount} minimumDeposit={minimumDeposit} onAmountChange={setAmount} onTypeChange={(nextType) => { setType(nextType); setStepIndex(0); }} onUseBalance={() => setAmount(String(balance))} requestType={type} /> : null}

						{stepIndex === 1 ? <WalletPaymentDetailsStep accountName={accountName} accounts={readyAccounts} colors={colors} enabledMethods={enabledMethods} note={note} onAccountNameChange={setAccountName} onNoteChange={setNote} onPaymentAccountChange={setPaymentAccountId} onPaymentMethodChange={setPaymentMethod} onPhoneChange={setPhone} onReferenceChange={setReference} paymentMethod={selectedPaymentMethod} phone={phone} reference={reference} requestType={type} selectedAccount={selectedAccount} /> : null}

						{type === "deposit" && stepIndex === 2 ? <WalletReceiptStep colors={colors} isUploading={isUploading} onChoose={() => void chooseProof()} previewUri={proofPreview} proof={proof} /> : null}

						{stepIndex === steps.length - 1 ? <WalletReviewStep accountName={accountName} amount={numericAmount} colors={colors} formatAmount={formatAmount} paymentMethod={selectedPaymentMethod} phone={phone} requestType={type} selectedAccount={selectedAccount} /> : null}
					</View>

					<View style={[styles.footer, { borderTopColor: colors.border }]}>
						<Pressable disabled={stepIndex === 0 || isBusy} onPress={() => setStepIndex((current) => Math.max(0, current - 1))} style={({ pressed }) => [styles.backButton, (pressed || stepIndex === 0 || isBusy) && { opacity: 0.45 }]}><Text style={[styles.backText, { color: colors.text }]}>{t("wallet.back")}</Text></Pressable>
						<Pressable disabled={!canContinue || isBusy} onPress={() => { if (stepIndex === steps.length - 1) { void submit(); } else { setStepIndex((current) => current + 1); } }} style={({ pressed }) => [styles.nextButton, { backgroundColor: colors.accent }, (!canContinue || pressed || isBusy) && { opacity: 0.55 }]}>{isSubmitting ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.nextText, { color: colors.textOnAccent }]}>{stepIndex === steps.length - 1 ? t("wallet.submit") : t("wallet.continue")}</Text>}</Pressable>
					</View>
				</View>

				{success ? <View style={[styles.notice, { backgroundColor: colors.accentMuted, borderColor: colors.accent }]}><Text style={[styles.noticeText, { color: colors.accent }]}>{success}</Text></View> : null}
				{error ? <View style={[styles.notice, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}><Text style={[styles.noticeText, { color: colors.danger }]}>{error}</Text></View> : null}

				<WalletRequestHistory cancelingRequestId={cancelingRequestId} colors={colors} formatAmount={formatAmount} formatWhen={formatWhen} isLoading={walletQuery.isLoading} onCancel={requestCancel} onViewAll={() => router.push("/(player)/wallet-history" as Href)} requests={requests.slice(0, 3)} />
				<WalletActivityList colors={colors} entries={ledger.slice(0, 3)} formatAmount={formatAmount} formatWhen={formatWhen} isLoading={walletQuery.isLoading} onViewAll={() => router.push("/(player)/wallet-history" as Href)} />
			</ScrollView>
		</SafeAreaView>
	);
}

function canSubmit(type: WalletRequestType, amount: number, balance: number, account: PaymentAccount | undefined, accountName: string, phone: string, reference: string, proof: WalletProofUpload | null, enabledMethods: PaymentMethod[], paymentMethod: PaymentMethod) {
	if (!amount || (type === "deposit" && amount < minimumDeposit) || (type === "withdrawal" && amount > balance)) return false;
	if (!accountName.trim() || !phone.trim()) return false;
	return type === "deposit" ? Boolean(account && /^\d{6}$/.test(reference) && proof) : enabledMethods.includes(paymentMethod);
}

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	heading: { alignItems: "flex-start", flexDirection: "row", gap: 12, justifyContent: "space-between" },
	headingCopy: { flex: 1, flexShrink: 1, minWidth: 0 },
	eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.25 },
	title: { fontSize: 28, fontWeight: "900", letterSpacing: -0.7, marginTop: 5 },
	subtitle: { fontSize: 13, lineHeight: 19, marginTop: 5 },
	balanceBadge: { alignItems: "flex-end", borderRadius: appRadius.surface, flexShrink: 0, minWidth: 110, paddingHorizontal: 12, paddingVertical: 10 },
	balanceBadgeLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.75 },
	balanceBadgeValue: { fontSize: 18, fontWeight: "900", marginTop: 5 },
	wizard: { borderWidth: 1, overflow: "hidden" },
	wizardHeader: { paddingHorizontal: 16, paddingTop: 18 },
	stepProgress: { fontSize: 11, fontWeight: "900", letterSpacing: 0.35, marginBottom: 12 },
	stepper: { flexDirection: "row", justifyContent: "space-between" },
	stepItem: { alignItems: "center", flex: 1, gap: 7 },
	stepCircle: { alignItems: "center", borderRadius: 999, borderWidth: 1, height: 27, justifyContent: "center", width: 27 },
	stepText: { fontSize: 12, fontWeight: "900" },
	stepLabel: { fontSize: 9, fontWeight: "800", textAlign: "center" },
	body: { gap: 15, padding: 18 },
	sectionTitle: { fontSize: 20, fontWeight: "900" },
	typeSwitch: { flexDirection: "row", gap: 9 },
	choice: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flex: 1, justifyContent: "center", minHeight: 48, paddingHorizontal: 8 },
	choiceText: { fontSize: 14, fontWeight: "900" },
	field: { gap: 7 },
	fieldLabel: { fontSize: 13, fontWeight: "800" },
	input: { borderRadius: appRadius.control, borderWidth: 1, fontSize: 15, minHeight: 50, paddingHorizontal: 13, paddingVertical: 11 },
	helper: { fontSize: 12, lineHeight: 18 },
	maxButton: { alignSelf: "flex-start", borderBottomWidth: 1, paddingBottom: 4 },
	maxButtonText: { fontSize: 12, fontWeight: "800" },
	methodGrid: { gap: 9 },
	accountOption: { borderRadius: appRadius.control, borderWidth: 1, gap: 4, padding: 13 },
	accountLabel: { fontSize: 14, fontWeight: "900" },
	accountText: { fontSize: 12 },
	instructionCard: { borderRadius: appRadius.control, borderWidth: 1, padding: 13 },
	instructionTitle: { fontSize: 13, fontWeight: "900" },
	instructionText: { fontSize: 12, lineHeight: 18, marginTop: 5 },
	proofButton: { alignItems: "center", borderRadius: appRadius.surface, borderStyle: "dashed", borderWidth: 1, justifyContent: "center", minHeight: 175, overflow: "hidden", padding: 15 },
	proofIcon: { fontSize: 28, fontWeight: "800" },
	proofTitle: { fontSize: 14, fontWeight: "900", marginTop: 8, textAlign: "center" },
	proofHint: { fontSize: 12, marginTop: 5, textAlign: "center" },
	preview: { borderRadius: 10, height: 112, marginBottom: 4, resizeMode: "cover", width: "100%" },
	reviewCard: { borderRadius: appRadius.surface, borderWidth: 1, overflow: "hidden" },
	reviewRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 13 },
	reviewLabel: { fontSize: 12 },
	reviewValue: { flexShrink: 1, fontSize: 13, fontWeight: "900", marginLeft: 18, textAlign: "right" },
	reviewNotice: { fontSize: 12, lineHeight: 18, padding: 14, paddingTop: 4 },
	footer: { alignItems: "center", borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", padding: 14 },
	backButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
	backText: { fontSize: 14, fontWeight: "800" },
	nextButton: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 48, minWidth: 142, paddingHorizontal: 16 },
	nextText: { fontSize: 14, fontWeight: "900" },
	notice: { borderRadius: appRadius.surface, borderWidth: 1, padding: 13 },
	noticeText: { fontSize: 13, fontWeight: "700", lineHeight: 19 },
	requestSection: { borderWidth: 1, padding: 16 },
	requestTitle: { fontSize: 18, fontWeight: "900", marginBottom: 5 },
	activityDescription: { fontSize: 12, lineHeight: 18, marginBottom: 4 },
	emptyText: { fontSize: 13, paddingVertical: 18, textAlign: "center" },
	requestRow: { alignItems: "center", borderTopWidth: 1, flexDirection: "row", gap: 12, justifyContent: "space-between", paddingVertical: 14 },
	requestMeta: { alignItems: "center", flexDirection: "row", gap: 8 },
	requestKind: { fontSize: 14, fontWeight: "900" },
	requestDetail: { fontSize: 12, marginTop: 4 },
	requestAmount: { fontSize: 15, fontWeight: "900" },
	activityRow: { alignItems: "center", borderTopWidth: 1, flexDirection: "row", gap: 10, paddingVertical: 13 },
	activityIcon: { alignItems: "center", borderRadius: 12, height: 34, justifyContent: "center", width: 34 },
	balanceAfter: { fontSize: 10, marginTop: 3 },
	status: { borderRadius: appRadius.pill, paddingHorizontal: 8, paddingVertical: 4 },
	statusText: { fontSize: 9, fontWeight: "900", textTransform: "uppercase" },
	cancelText: { fontSize: 12, fontWeight: "800" },
} as const;
