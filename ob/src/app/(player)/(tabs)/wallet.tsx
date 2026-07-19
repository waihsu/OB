import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Image,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, playerApiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { appRadius, useAppTheme } from "@/theme/tokens";

type WalletRequestType = "deposit" | "withdrawal";
type PaymentMethod = "kpay" | "wavepay";
type PaymentAccount = {
	accountName: string;
	enabled: boolean;
	id: string;
	instructions: string;
	label: string;
	method: PaymentMethod;
	phone: string;
};
type WalletRequest = {
	amount: number;
	createdAt: string;
	id: string;
	paymentAccountName: string | null;
	paymentMethod: "cash" | PaymentMethod;
	paymentReference: string | null;
	reviewNote: string | null;
	status: "approved" | "cancelled" | "pending" | "rejected";
	type: WalletRequestType;
};
type LedgerEntry = {
	amount: number;
	balanceAfter: number;
	createdAt: string;
	id: string;
	note: string | null;
	referenceType: string;
	type: "bet_debit" | "bet_refund" | "manual_credit" | "manual_debit" | "settlement_credit";
};
type Dashboard = { player?: { walletBalance?: number | null } };
type Upload = { key: string; name: string; url: string };

const minimumDeposit = 1_000;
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
	const [dashboard, setDashboard] = useState<Dashboard | null>(null);
	const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
	const [requests, setRequests] = useState<WalletRequest[]>([]);
	const [ledger, setLedger] = useState<LedgerEntry[]>([]);
	const [type, setType] = useState<WalletRequestType>("deposit");
	const [stepIndex, setStepIndex] = useState(0);
	const [amount, setAmount] = useState("1000");
	const [paymentAccountId, setPaymentAccountId] = useState("");
	const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("kpay");
	const [accountName, setAccountName] = useState("");
	const [phone, setPhone] = useState("");
	const [reference, setReference] = useState("");
	const [note, setNote] = useState("");
	const [proof, setProof] = useState<Upload | null>(null);
	const [proofPreview, setProofPreview] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isUploading, setIsUploading] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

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
	const steps = type === "deposit" ? ["Amount", "Payment details", "Receipt", "Review"] : ["Amount", "Payout details", "Review"];
	const step = steps[stepIndex] ?? steps[0];
	const isBusy = isSubmitting || isUploading;
	const amountReady = numericAmount > 0 && (type === "withdrawal" ? numericAmount <= balance : numericAmount >= minimumDeposit);
	const detailsReady = type === "deposit"
		? Boolean(selectedAccount && accountName.trim() && phone.trim() && /^\d{6}$/.test(reference))
		: Boolean(enabledMethods.includes(selectedPaymentMethod) && accountName.trim() && phone.trim());
	const canContinue = stepIndex === 0 ? amountReady : step === "Payment details" || step === "Payout details" ? detailsReady : step === "Receipt" ? Boolean(proof) : canSubmit(type, numericAmount, balance, selectedAccount, accountName, phone, reference, proof, enabledMethods, selectedPaymentMethod);
	const clearExpiredSession = useCallback(async (caught: unknown) => {
		if (caught instanceof ApiError && caught.status === 401) {
			await authClient.signOut();
		}
	}, []);

	const load = useCallback(async (refresh = false) => {
		if (refresh) {
			setIsRefreshing(true);
		} else {
			setIsLoading(true);
		}
		setError(null);
		try {
			const [nextDashboard, paymentAccounts, walletRequests, walletLedger] = await Promise.all([
				playerApiFetch<Dashboard>("/player/dashboard"),
				playerApiFetch<{ accounts: PaymentAccount[] }>("/player/payment-accounts"),
				playerApiFetch<WalletRequest[]>("/player/wallet-requests?limit=12"),
				playerApiFetch<LedgerEntry[]>("/player/ledger?limit=12"),
			]);
			setDashboard(nextDashboard);
			setAccounts(paymentAccounts.accounts);
			setRequests(walletRequests);
			setLedger(walletLedger);
		} catch (caught) {
			await clearExpiredSession(caught);
			setError(caught instanceof Error ? caught.message : "Unable to load wallet information.");
		} finally {
			setIsLoading(false);
			setIsRefreshing(false);
		}
	}, [clearExpiredSession]);

	useEffect(() => {
		const timer = setTimeout(() => {
			void load();
		}, 0);
		return () => clearTimeout(timer);
	}, [load]);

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
		setError(null);
		const result = await ImagePicker.launchImageLibraryAsync({
			allowsEditing: false,
			mediaTypes: ["images"],
			quality: 0.8,
		});
		if (result.canceled || !result.assets[0]) return;

		const asset = result.assets[0];
		const mimeType = asset.mimeType ?? "image/jpeg";
		if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
			setError("Use a JPG, PNG, or WebP screenshot for the receipt.");
			return;
		}
		if (asset.fileSize && asset.fileSize > 4 * 1024 * 1024) {
			setError("The receipt must be 4MB or smaller.");
			return;
		}

		setIsUploading(true);
		try {
			const formData = new FormData();
			formData.append("file", {
				name: asset.fileName ?? `receipt.${mimeType.split("/")[1] ?? "jpg"}`,
				type: mimeType,
				uri: asset.uri,
			} as unknown as Blob);
			const uploaded = await playerApiFetch<Upload>("/player/wallet-proof", { body: formData, method: "POST" });
			setProof(uploaded);
			setProofPreview(asset.uri);
		} catch (caught) {
			await clearExpiredSession(caught);
			setError(caught instanceof Error ? caught.message : "Receipt upload failed.");
		} finally {
			setIsUploading(false);
		}
	};

	const submit = async () => {
		if (!canSubmit(type, numericAmount, balance, selectedAccount, accountName, phone, reference, proof, enabledMethods, selectedPaymentMethod)) return;
		setError(null);
		setSuccess(null);
		setIsSubmitting(true);
		try {
			await playerApiFetch<WalletRequest>("/player/wallet-requests", {
				body: JSON.stringify({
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
				}),
				method: "POST",
			});
			setSuccess("Request submitted. Operations will review it before your balance changes.");
			resetForm();
			await load(true);
		} catch (caught) {
			await clearExpiredSession(caught);
			setError(caught instanceof Error ? caught.message : "Unable to submit your request.");
		} finally {
			setIsSubmitting(false);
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
							await playerApiFetch(`/player/wallet-requests/${request.id}/cancel`, { method: "POST" });
							await load(true);
						} catch (caught) {
							await clearExpiredSession(caught);
							setError(caught instanceof Error ? caught.message : "Unable to cancel this request.");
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
				refreshControl={<RefreshControl onRefresh={() => void load(true)} refreshing={isRefreshing} tintColor={colors.accent} />}
			>
				<View style={styles.heading}>
					<View style={styles.headingCopy}><Text style={[styles.eyebrow, { color: colors.accent }]}>WALLET DESK</Text><Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>Deposit or withdraw</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Every request is reviewed before money moves.</Text></View>
					<View style={[styles.balanceBadge, { backgroundColor: colors.accentMuted }]}><Text style={[styles.balanceBadgeLabel, { color: colors.accent }]}>AVAILABLE</Text><Text style={[styles.balanceBadgeValue, { color: colors.text }]}>{formatAmount(balance)}</Text></View>
				</View>

				<View style={[styles.wizard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<View style={styles.wizardHeader}>
						<View style={styles.stepper}>{steps.map((label, index) => <View key={label} style={styles.stepItem}><View style={[styles.stepCircle, { backgroundColor: index <= stepIndex ? colors.accent : colors.surface, borderColor: index <= stepIndex ? colors.accent : colors.border }]}><Text style={[styles.stepText, { color: index <= stepIndex ? colors.textOnAccent : colors.textSubtle }]}>{index < stepIndex ? "✓" : index + 1}</Text></View><Text numberOfLines={1} style={[styles.stepLabel, { color: index === stepIndex ? colors.text : colors.textSubtle }]}>{label}</Text></View>)}</View>
					</View>

					<View style={styles.body}>
						<Text style={[styles.sectionTitle, { color: colors.text }]}>{step}</Text>
						{stepIndex === 0 ? <>
							<View style={styles.typeSwitch}><Choice colors={colors} label="Deposit" active={type === "deposit"} onPress={() => { setType("deposit"); setStepIndex(0); }} /><Choice colors={colors} label="Withdraw" active={type === "withdrawal"} onPress={() => { setType("withdrawal"); setStepIndex(0); }} /></View>
							<Field colors={colors} label={type === "deposit" ? `Amount (minimum ${formatAmount(minimumDeposit)})` : "Amount"} keyboardType="numeric" onChangeText={(value) => setAmount(value.replace(/[^0-9]/g, ""))} value={amount} />
							{type === "withdrawal" ? <Pressable onPress={() => setAmount(String(balance))} style={[styles.maxButton, { borderColor: colors.border }]}><Text style={[styles.maxButtonText, { color: colors.accent }]}>Use available balance: {formatAmount(balance)}</Text></Pressable> : null}
							<Text style={[styles.helper, { color: numericAmount > balance && type === "withdrawal" ? colors.danger : colors.muted }]}>{type === "deposit" ? "Minimum deposit is 1,000. Your balance changes only after approval." : numericAmount > balance ? "This is higher than your approved available balance." : "Your balance is checked again when Operations approves the request."}</Text>
						</> : null}

						{step === "Payment details" ? <>
							<Text style={[styles.helper, { color: colors.muted }]}>Choose the OB account you paid, then enter the transfer details from your payment app.</Text>
							<View style={styles.methodGrid}>{readyAccounts.map((account) => <Pressable key={account.id} onPress={() => setPaymentAccountId(account.id)} style={[styles.accountOption, { backgroundColor: selectedAccount?.id === account.id ? colors.accentMuted : colors.surface, borderColor: selectedAccount?.id === account.id ? colors.accent : colors.border }]}><Text style={[styles.accountLabel, { color: colors.text }]}>{account.label}</Text><Text style={[styles.accountText, { color: colors.muted }]}>{account.accountName} · {account.phone}</Text></Pressable>)}</View>
							{selectedAccount ? <View style={[styles.instructionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.instructionTitle, { color: colors.text }]}>Send to {selectedAccount.accountName}</Text><Text style={[styles.instructionText, { color: colors.muted }]}>{selectedAccount.phone}{selectedAccount.instructions ? `\n${selectedAccount.instructions}` : ""}</Text></View> : <Text style={[styles.helper, { color: colors.danger }]}>No payment account is available. Please contact support.</Text>}
							<Field colors={colors} label="Your payment account name" onChangeText={setAccountName} value={accountName} />
							<Field colors={colors} label="Your payment phone number" keyboardType="phone-pad" onChangeText={setPhone} value={phone} />
							<Field colors={colors} label="Transaction ID — last 6 digits" keyboardType="numeric" maxLength={6} onChangeText={(value) => setReference(value.replace(/[^0-9]/g, ""))} value={reference} />
							<Field colors={colors} label="Note (optional)" multiline onChangeText={setNote} value={note} />
						</> : null}

						{step === "Payout details" ? <>
							<Text style={[styles.helper, { color: colors.muted }]}>Choose where you want to receive the money. Operations assigns its own payout account internally.</Text>
							<View style={styles.typeSwitch}>{(["kpay", "wavepay"] as const).map((method) => <Choice key={method} colors={colors} label={method === "kpay" ? "KPay" : "WavePay"} disabled={!enabledMethods.includes(method)} active={selectedPaymentMethod === method} onPress={() => setPaymentMethod(method)} />)}</View>
							<Field colors={colors} label="Recipient account name" onChangeText={setAccountName} value={accountName} />
							<Field colors={colors} label="Recipient phone number" keyboardType="phone-pad" onChangeText={setPhone} value={phone} />
							<Field colors={colors} label="Note (optional)" multiline onChangeText={setNote} value={note} />
						</> : null}

						{step === "Receipt" ? <>
							<Text style={[styles.helper, { color: colors.muted }]}>Upload the payment-app screenshot. JPG, PNG, or WebP only; maximum 4MB.</Text>
							<Pressable disabled={isBusy} onPress={() => void chooseProof()} style={({ pressed }) => [styles.proofButton, { backgroundColor: colors.surface, borderColor: proof ? colors.accent : colors.border }, (pressed || isBusy) && { opacity: 0.7 }]}>{isUploading ? <ActivityIndicator color={colors.accent} /> : proofPreview ? <Image source={{ uri: proofPreview }} style={styles.preview} /> : <Text style={[styles.proofIcon, { color: colors.accent }]}>↑</Text>}<Text style={[styles.proofTitle, { color: colors.text }]}>{proof ? proof.name : "Choose receipt screenshot"}</Text><Text style={[styles.proofHint, { color: colors.muted }]}>{proof ? "Uploaded securely. Tap to replace." : "Choose from your device photo library."}</Text></Pressable>
						</> : null}

						{step === "Review" ? <View style={[styles.reviewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><ReviewRow colors={colors} label="Request" value={type === "deposit" ? "Deposit" : "Withdrawal"} /><ReviewRow colors={colors} label="Amount" value={formatAmount(numericAmount)} /><ReviewRow colors={colors} label="Payment method" value={type === "deposit" ? selectedAccount?.label ?? "—" : selectedPaymentMethod === "kpay" ? "KPay" : "WavePay"} /><ReviewRow colors={colors} label={type === "deposit" ? "Sender" : "Recipient"} value={`${accountName || "—"} · ${phone || "—"}`} last /><Text style={[styles.reviewNotice, { color: colors.muted }]}>Submitting creates a pending request. It does not change your wallet balance until Operations approves it.</Text></View> : null}
					</View>

					<View style={[styles.footer, { borderTopColor: colors.border }]}>
						<Pressable disabled={stepIndex === 0 || isBusy} onPress={() => setStepIndex((current) => Math.max(0, current - 1))} style={({ pressed }) => [styles.backButton, (pressed || stepIndex === 0 || isBusy) && { opacity: 0.45 }]}><Text style={[styles.backText, { color: colors.text }]}>← Back</Text></Pressable>
						<Pressable disabled={!canContinue || isBusy} onPress={() => { if (stepIndex === steps.length - 1) { void submit(); } else { setStepIndex((current) => current + 1); } }} style={({ pressed }) => [styles.nextButton, { backgroundColor: colors.accent }, (!canContinue || pressed || isBusy) && { opacity: 0.55 }]}>{isSubmitting ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.nextText, { color: colors.textOnAccent }]}>{stepIndex === steps.length - 1 ? "Submit request" : "Continue →"}</Text>}</Pressable>
					</View>
				</View>

				{success ? <View style={[styles.notice, { backgroundColor: colors.accentMuted, borderColor: colors.accent }]}><Text style={[styles.noticeText, { color: colors.accent }]}>{success}</Text></View> : null}
				{error ? <View style={[styles.notice, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}><Text style={[styles.noticeText, { color: colors.danger }]}>{error}</Text></View> : null}

				<View style={[styles.requestSection, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}><Text style={[styles.requestTitle, { color: colors.text }]}>Recent requests</Text>{isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : requests.length === 0 ? <Text style={[styles.emptyText, { color: colors.muted }]}>No wallet requests yet.</Text> : requests.map((request) => <View key={request.id} style={[styles.requestRow, { borderTopColor: colors.border }]}><View style={{ flex: 1 }}><View style={styles.requestMeta}><Text style={[styles.requestKind, { color: colors.text }]}>{request.type === "deposit" ? "Deposit" : "Withdrawal"}</Text><Status colors={colors} status={request.status} /></View><Text style={[styles.requestDetail, { color: colors.muted }]}>{request.paymentMethod === "kpay" ? "KPay" : request.paymentMethod === "wavepay" ? "WavePay" : "Cash"} · {formatWhen(request.createdAt)}</Text>{request.reviewNote ? <Text style={[styles.requestDetail, { color: colors.muted }]}>{request.reviewNote}</Text> : null}</View><View style={{ alignItems: "flex-end", gap: 9 }}><Text style={[styles.requestAmount, { color: colors.text }]}>{formatAmount(request.amount)}</Text>{request.status === "pending" ? <Pressable onPress={() => requestCancel(request)}><Text style={[styles.cancelText, { color: colors.danger }]}>Cancel</Text></Pressable> : null}</View></View>)}</View>
				<View style={[styles.requestSection, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<Text style={[styles.requestTitle, { color: colors.text }]}>Wallet activity</Text>
					<Text style={[styles.activityDescription, { color: colors.muted }]}>Approved movements only. Pending requests do not appear here until Operations approves them.</Text>
					{isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : ledger.length === 0 ? <Text style={[styles.emptyText, { color: colors.muted }]}>No approved wallet activity yet.</Text> : ledger.map((entry) => <LedgerRow colors={colors} entry={entry} key={entry.id} />)}
				</View>
			</ScrollView>
		</SafeAreaView>
	);
}

function canSubmit(type: WalletRequestType, amount: number, balance: number, account: PaymentAccount | undefined, accountName: string, phone: string, reference: string, proof: Upload | null, enabledMethods: PaymentMethod[], paymentMethod: PaymentMethod) {
	if (!amount || (type === "deposit" && amount < minimumDeposit) || (type === "withdrawal" && amount > balance)) return false;
	if (!accountName.trim() || !phone.trim()) return false;
	return type === "deposit" ? Boolean(account && /^\d{6}$/.test(reference) && proof) : enabledMethods.includes(paymentMethod);
}

function Choice({ active, colors, disabled = false, label, onPress }: { active: boolean; colors: ReturnType<typeof useAppTheme>; disabled?: boolean; label: string; onPress: () => void }) {
	return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.choice, { backgroundColor: active ? colors.accentMuted : colors.surface, borderColor: active ? colors.accent : colors.border }, (disabled || pressed) && { opacity: 0.45 }]}><Text style={[styles.choiceText, { color: active ? colors.accent : colors.text }]}>{label}</Text></Pressable>;
}

function Field({ colors, label, ...props }: { colors: ReturnType<typeof useAppTheme>; label: string } & React.ComponentProps<typeof TextInput>) {
	return <View style={styles.field}><Text style={[styles.fieldLabel, { color: colors.text }]}>{label}</Text><TextInput placeholderTextColor={colors.textSubtle} style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} {...props} /></View>;
}

function ReviewRow({ colors, label, last = false, value }: { colors: ReturnType<typeof useAppTheme>; label: string; last?: boolean; value: string }) {
	return <View style={[styles.reviewRow, !last && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}><Text style={[styles.reviewLabel, { color: colors.muted }]}>{label}</Text><Text style={[styles.reviewValue, { color: colors.text }]}>{value}</Text></View>;
}

function Status({ colors, status }: { colors: ReturnType<typeof useAppTheme>; status: WalletRequest["status"] }) {
	const color = status === "approved" ? colors.accent : status === "pending" ? colors.mutedStrong : status === "rejected" ? colors.danger : colors.textSubtle;
	return <View style={[styles.status, { backgroundColor: status === "approved" ? colors.accentMuted : colors.surface }]}><Text style={[styles.statusText, { color }]}>{status}</Text></View>;
}

function LedgerRow({ colors, entry }: { colors: ReturnType<typeof useAppTheme>; entry: LedgerEntry }) {
	const label = {
		bet_debit: "Bet stake",
		bet_refund: "Bet refund",
		manual_credit: "Wallet credit",
		manual_debit: "Wallet debit",
		settlement_credit: "Winning payout",
	}[entry.type];
	const isCredit = entry.amount > 0;
	return <View style={[styles.activityRow, { borderTopColor: colors.border }]}>
		<View style={[styles.activityIcon, { backgroundColor: isCredit ? colors.accentMuted : colors.surface }]}><Text style={{ color: isCredit ? colors.accent : colors.mutedStrong, fontSize: 16, fontWeight: "900" }}>{isCredit ? "+" : "−"}</Text></View>
		<View style={{ flex: 1, minWidth: 0 }}><Text style={[styles.requestKind, { color: colors.text }]}>{label}</Text><Text numberOfLines={1} style={[styles.requestDetail, { color: colors.muted }]}>{formatWhen(entry.createdAt)}{entry.note ? ` · ${entry.note}` : ""}</Text></View>
		<View style={{ alignItems: "flex-end" }}><Text style={[styles.requestAmount, { color: isCredit ? colors.accent : colors.text }]}>{isCredit ? "+" : "−"}{formatAmount(Math.abs(entry.amount))}</Text><Text style={[styles.balanceAfter, { color: colors.muted }]}>Balance {formatAmount(entry.balanceAfter)}</Text></View>
	</View>;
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
