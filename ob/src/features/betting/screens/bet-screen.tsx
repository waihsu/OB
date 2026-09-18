import { useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Modal,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MAX_BET_NUMBERS_PER_BATCH, expandTwoDPattern, TWO_D_PATTERNS, type TwoDPatternKind } from "shared";
import { TwoDMethodGrid } from "@/features/betting/components/two-d-method-grid";
import { ThreeDNumberEntry } from "@/features/betting/components/three-d-number-entry";
import { twoDMethodLabels } from "@/features/betting/constants/two-d-methods";
import { useBettingMutations, useBettingOverviewQuery, useBettingRealtime } from "@/features/betting/hooks/use-betting";
import type { Draw, GameType } from "@/features/betting/types/betting.types";
import { useLanguage } from "@/i18n/language";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

const formatAmount = (amount: number) => new Intl.NumberFormat("en-US").format(amount);
// This feature owns its API data, market rules, native numeric inputs, and bet mutations.
const emptyDraws: Draw[] = [];
const reviewKey = (drawId: string, amount: number, numbers: string[]) => JSON.stringify({ amount, drawId, numbers: [...numbers].sort() });
const formatMarketClose = (closeAt: string) => new Date(closeAt).toLocaleTimeString("en-US", {
	hour: "numeric",
	minute: "2-digit",
	timeZone: "Asia/Yangon",
});
const twoDPatternError = (t: (key: string) => string, error: "inputNotAllowed" | "oneDigitRequired" | "twoDigitsRequired") => ({
	inputNotAllowed: t("bet.patternNoInput"),
	oneDigitRequired: t("bet.patternOneDigit"),
	twoDigitsRequired: t("bet.patternTwoDigits"),
})[error];

export default function BetScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const [gameType, setGameType] = useState<GameType>("two_d");
	const bettingQuery = useBettingOverviewQuery(gameType);
	const { placeBatch, reviewNumbers } = useBettingMutations();
	useBettingRealtime();
	const dashboard = bettingQuery.data?.dashboard ?? null;
	const draws = bettingQuery.data?.draws ?? emptyDraws;
	const limits = bettingQuery.data?.limits ?? null;
	const [selectedDrawId, setSelectedDrawId] = useState("");
	const [numberInput, setNumberInput] = useState("");
	const [twoDInput, setTwoDInput] = useState("");
	const [twoDMethod, setTwoDMethod] = useState<TwoDPatternKind>("direct");
	const [twoDMethodError, setTwoDMethodError] = useState<string | null>(null);
	const [showTwoDGrid, setShowTwoDGrid] = useState(false);
	const [numbers, setNumbers] = useState<string[]>([]);
	const [stake, setStake] = useState("100");
	const [reviewedKey, setReviewedKey] = useState("");
	const [rejected, setRejected] = useState<string[]>([]);
	const [localError, setLocalError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isSlipOpen, setSlipOpen] = useState(false);

	// The API decides whether a draw is open. The client must not close a market from its
	// own device clock, which can be wrong or intentionally changed.
	const openDraws = useMemo(() => draws.filter((draw) => draw.status === "open"), [draws]);
	// An open draw whose result arrives first must be the first choice. We sort only
	// the API-provided schedule; market eligibility remains server-authoritative.
	const visibleDraws = useMemo(
		() => openDraws
			.filter((draw) => draw.gameType === gameType)
			.sort((left, right) => new Date(left.closeAt).getTime() - new Date(right.closeAt).getTime()),
		[gameType, openDraws],
	);
	const selectedDraw = visibleDraws.find((draw) => draw.id === selectedDrawId) ?? visibleDraws[0];
	const numberWidth = gameType === "three_d" ? 3 : 2;
	const numericStake = Number(stake || 0);
	const balance = dashboard?.player?.walletBalance ?? 0;
	const totalStake = numericStake * numbers.length;
	const currentReviewKey = reviewKey(selectedDraw?.id ?? "", numericStake, numbers);
	const twoDPreview = useMemo(() => expandTwoDPattern(twoDMethod, twoDInput), [twoDInput, twoDMethod]);
	const selectedTwoDPattern = TWO_D_PATTERNS.find((pattern) => pattern.kind === twoDMethod);
	const twoDInputDigits = selectedTwoDPattern?.inputMode === "oneDigit" ? 1 : 2;
	const needsTwoDInput = selectedTwoDPattern?.inputMode !== "none";
	const isReviewing = reviewNumbers.isPending;
	const isPlacing = placeBatch.isPending;
	const error = localError ?? (bettingQuery.error instanceof Error ? bettingQuery.error.message : null);
	const canReview = Boolean(selectedDraw && numbers.length && numericStake >= (limits?.minBet ?? 1) && totalStake <= balance);
	const canPlace = canReview && reviewedKey === currentReviewKey && rejected.length === 0 && !isReviewing;

	const changeGame = (next: GameType) => {
		setGameType(next);
		setSelectedDrawId("");
		setNumberInput("");
		setTwoDInput("");
		setTwoDMethod("direct");
		setTwoDMethodError(null);
		setShowTwoDGrid(false);
		setNumbers([]);
		setReviewedKey("");
		setRejected([]);
		setSuccess(null);
		setSlipOpen(false);
	};

	const addNumber = () => {
		const next = numberInput.replace(/\D/g, "").slice(0, numberWidth).padStart(numberWidth, "0");
		if (numbers.length >= MAX_BET_NUMBERS_PER_BATCH) {
			setLocalError(`A bet slip can contain up to ${MAX_BET_NUMBERS_PER_BATCH} numbers.`);
			return;
		}
		if (next.length !== numberWidth || numbers.includes(next)) return;
		setNumbers((current) => [...current, next].sort());
		setNumberInput("");
		setReviewedKey("");
		setRejected([]);
		if (numbers.length === 0) setSlipOpen(true);
	};

	const chooseTwoDMethod = (method: TwoDPatternKind) => {
		const nextPattern = TWO_D_PATTERNS.find((pattern) => pattern.kind === method);
		const digits = twoDInput.replace(/\D/g, "");
		const nextInput = nextPattern?.inputMode === "twoDigits"
			? digits.slice(0, 2)
			: nextPattern?.inputMode === "oneDigit" && digits.length === 1
				? digits
				: "";

		setTwoDMethod(method);
		setTwoDInput(nextInput);
		setTwoDMethodError(
			nextPattern?.inputMode === "oneDigit" && digits.length > 1
				? t("bet.patternOneDigit")
				: null,
		);
	};

	const addTwoDPreview = () => {
		if (!selectedDraw) {
			setTwoDMethodError("အရင်ဆုံး ဖွင့်ထားသော 2D market ကိုရွေးပါ။");
			return;
		}
		if (!twoDPreview.ok) {
			setTwoDMethodError(twoDPatternError(t, twoDPreview.error));
			return;
		}

		const existing = new Set(numbers);
		const availableSlots = Math.max(0, MAX_BET_NUMBERS_PER_BATCH - numbers.length);
		const accepted = twoDPreview.numbers.filter((number) => !existing.has(number)).slice(0, availableSlots);
		if (accepted.length === 0) {
			setTwoDMethodError(`Slip တွင် နံပါတ် ${MAX_BET_NUMBERS_PER_BATCH} ခုအထိသာ ထည့်နိုင်သည်။`);
			return;
		}

		setNumbers((current) => [...current, ...accepted].sort());
		setReviewedKey("");
		setRejected([]);
		setTwoDMethodError(null);
		setSuccess(`${accepted.length} ခုကို bet slip ထဲထည့်ပြီးပါပြီ။`);
		if (numbers.length === 0) setSlipOpen(true);
	};

	const toggleTwoDNumber = (number: string) => {
		if (numbers.includes(number)) {
			setNumbers((current) => current.filter((item) => item !== number));
		} else if (numbers.length >= MAX_BET_NUMBERS_PER_BATCH) {
			setLocalError(`A bet slip can contain up to ${MAX_BET_NUMBERS_PER_BATCH} numbers.`);
			return;
		} else {
			setNumbers((current) => [...current, number].sort());
			if (numbers.length === 0) setSlipOpen(true);
		}
		setReviewedKey("");
		setRejected([]);
	};

	const addRandomTwoDNumber = () => {
		if (!selectedDraw) return;
		const number = Math.floor(Math.random() * 100).toString().padStart(2, "0");
		toggleTwoDNumber(number);
	};

	const removeNumber = (number: string) => {
		const remaining = numbers.filter((item) => item !== number);
		setNumbers(remaining);
		setReviewedKey("");
		setRejected([]);
		if (remaining.length === 0) setSlipOpen(false);
	};

	const clearSlip = () => {
		setNumbers([]);
		setReviewedKey("");
		setRejected([]);
		setSlipOpen(false);
	};

	const review = async () => {
		if (!selectedDraw || !canReview) return;
		setLocalError(null);
		setSuccess(null);
		try {
			const rows = await reviewNumbers.mutateAsync({ drawId: selectedDraw.id, numbers });
			const invalid = rows.filter((row) => row.isBlocked || numericStake > (row.effectiveMaxBet ?? limits?.maxBet ?? 0) || numericStake > (row.remainingStake ?? limits?.perNumberCap ?? 0)).map((row) => row.number);
			setRejected(invalid);
			setReviewedKey(currentReviewKey);
			if (invalid.length) setLocalError(`${invalid.join(", ")} cannot be placed at this stake. Remove or change these numbers.`);
		} catch (caught) {
			setLocalError(caught instanceof Error ? caught.message : "Unable to validate the selected numbers.");
		}
	};

	const place = () => {
		if (!selectedDraw || !canPlace || isPlacing) return;
		Alert.alert(t("bet.placeConfirmTitle"), t("bet.placeConfirmMessage", { count: numbers.length, stake: formatAmount(numericStake), suffix: numbers.length === 1 ? "" : "s", total: formatAmount(totalStake) }), [
			{ style: "cancel", text: t("bet.reviewAgain") },
			{ text: t("bet.confirmPlace"), onPress: () => void confirmPlace() },
		]);
	};

	const confirmPlace = async () => {
		if (!selectedDraw) return;
		setLocalError(null);
		try {
			const receipt = await placeBatch.mutateAsync({
					amount: numericStake,
					drawId: selectedDraw.id,
					idempotencyKey: `ob-mobile-bets-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
					numbers,
			});
			setSuccess(`${receipt.entries.length} ticket${receipt.entries.length === 1 ? "" : "s"} placed. Approved balance: ${formatAmount(receipt.wallet.balance)}.`);
			setNumbers([]);
			setReviewedKey("");
			setRejected([]);
			setSlipOpen(false);
		} catch (caught) {
			setLocalError(caught instanceof Error ? caught.message : "Bets could not be placed. Your balance was not changed.");
		}
	};

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
		<ScrollView contentContainerStyle={[styles.content, numbers.length ? styles.contentWithSlipDock : undefined]} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl onRefresh={() => void bettingQuery.refetch()} refreshing={bettingQuery.isRefetching} tintColor={colors.accent} />}>
			<Text style={[styles.eyebrow, { color: colors.accent }]}>{gameType === "three_d" ? t("bet.threeDSlip") : t("bet.slip")}</Text>
			<Text style={[styles.title, { color: colors.text }]}>{gameType === "three_d" ? t("bet.threeDTitle") : t("bet.chooseNumbers")}</Text>
			<Text style={[styles.subtitle, { color: colors.muted }]}>{gameType === "three_d" ? t("bet.threeDSubtitle") : t("bet.subtitle")}</Text>

			<View style={[styles.balanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.balanceLabel, { color: colors.textSubtle }]}>{t("bet.availableBalance")}</Text><Text style={[styles.balanceValue, { color: colors.text }]}>{formatAmount(balance)}</Text></View>

			<View style={styles.switch}><Choice active={gameType === "two_d"} colors={colors} label="2D" onPress={() => changeGame("two_d")} /><Choice active={gameType === "three_d"} colors={colors} label="3D" onPress={() => changeGame("three_d")} /></View>

			<View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
				<Text style={[styles.sectionTitle, { color: colors.text }]}>{t("bet.openMarket")}</Text>
				{bettingQuery.isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : null}
				{!bettingQuery.isLoading && visibleDraws.length === 0 ? <Text style={[styles.helper, { color: colors.muted }]}>{t("bet.noMarket", { gameType: gameType === "two_d" ? "2D" : "3D" })}</Text> : null}
				<View style={styles.drawList}>{visibleDraws.map((draw) => <Pressable accessibilityRole="button" key={draw.id} onPress={() => { setSelectedDrawId(draw.id); setReviewedKey(""); setRejected([]); }} style={[styles.drawOption, { backgroundColor: selectedDraw?.id === draw.id ? colors.accentMuted : colors.surface, borderColor: selectedDraw?.id === draw.id ? colors.accent : colors.border }]}><View><Text style={[styles.drawName, { color: colors.text }]}>{draw.name}</Text><Text style={[styles.helper, { color: colors.muted }]}>{t("bet.closedAt", { time: formatMarketClose(draw.closeAt) })}</Text></View><Text style={[styles.openTag, { color: colors.accent }]}>{t("bet.open")}</Text></Pressable>)}</View>
			</View>

			<View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
				<Text style={[styles.sectionTitle, { color: colors.text }]}>{t("bet.numbersAndStake")}</Text>
				{gameType === "two_d" ? <>
					<Text style={[styles.helper, { color: colors.muted }]}>{t("bet.patternHint")}</Text>
					<View style={[styles.methodDisplay, { backgroundColor: colors.surface, borderColor: colors.border }]}>
						<View style={styles.methodInputWrap}><Text style={[styles.methodLabel, { color: colors.textSubtle }]}>{needsTwoDInput ? t("bet.enterNumber") : t("bet.patternAuto")}</Text>{needsTwoDInput ? <TextInput accessibilityLabel={`${twoDInputDigits}-digit number for ${twoDMethodLabels[twoDMethod]}`} editable={Boolean(selectedDraw)} keyboardType="number-pad" maxLength={twoDInputDigits} onChangeText={(value) => { setTwoDInput(value.replace(/\D/g, "").slice(0, twoDInputDigits)); setTwoDMethodError(null); }} placeholder={twoDInputDigits === 1 ? "0" : "00"} placeholderTextColor={colors.textSubtle} style={[styles.methodNumberInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }, !selectedDraw && { opacity: 0.45 }]} value={twoDInput} /> : <Text style={[styles.methodNumber, { color: colors.text }]}>{t("bet.ready")}</Text>}</View>
						{needsTwoDInput ? <Pressable accessibilityLabel={t("bet.clear")} disabled={!twoDInput} onPress={() => { setTwoDInput(""); setTwoDMethodError(null); }} style={[styles.clearInput, { borderColor: colors.border }, !twoDInput && { opacity: 0.45 }]}><Text style={[styles.clearInputText, { color: colors.mutedStrong }]}>{t("bet.clear")}</Text></Pressable> : null}
					</View>
					{!needsTwoDInput ? <Text style={[styles.helper, { color: colors.muted }]}>{t("bet.patternNoInputHint")}</Text> : null}
					<Text style={[styles.fieldLabel, { color: colors.text }]}>{t("bet.method")}</Text>
					<TwoDMethodGrid colors={colors} disabled={!selectedDraw} onSelect={chooseTwoDMethod} selected={twoDMethod} />
					<View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
						<View style={styles.previewHeader}><View><Text style={[styles.methodLabel, { color: colors.textSubtle }]}>{t("bet.methodPreview")}</Text><Text style={[styles.previewTitle, { color: colors.text }]}>{twoDMethodLabels[twoDMethod]} {twoDPreview.ok ? `· ${twoDPreview.numbers.length}` : ""}</Text></View><Pressable disabled={!twoDPreview.ok || !selectedDraw} onPress={addTwoDPreview} style={[styles.previewAdd, { backgroundColor: colors.accent }, (!twoDPreview.ok || !selectedDraw) && { opacity: 0.45 }]}><Text style={[styles.previewAddText, { color: colors.textOnAccent }]}>{t("bet.addToSlip")}</Text></Pressable></View>
						{twoDPreview.ok ? <View style={styles.previewNumbers}>{twoDPreview.numbers.slice(0, 24).map((number) => <View key={number} style={[styles.previewChip, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.previewChipText, { color: colors.text }]}>{number}</Text></View>)}{twoDPreview.numbers.length > 24 ? <Text style={[styles.helper, { color: colors.muted }]}>{t("bet.previewMore", { count: twoDPreview.numbers.length - 24 })}</Text> : null}</View> : <Text style={[styles.helper, { color: colors.muted }]}>{twoDPatternError(t, twoDPreview.error)}</Text>}
					</View>
					{twoDMethodError ? <Notice colors={colors} message={twoDMethodError} tone="error" /> : null}
				</> : <ThreeDNumberEntry canAdd={numberInput.length === numberWidth && Boolean(selectedDraw)} colors={colors} disabled={!selectedDraw} onAdd={addNumber} onChange={(value) => { setNumberInput(value); setReviewedKey(""); setRejected([]); }} value={numberInput} />}
				{gameType === "three_d" && numbers.length ? <Text style={[styles.fieldLabel, { color: colors.text }]}>{t("bet.threeDSelected")}</Text> : null}
				<View style={styles.chips}>{numbers.length ? numbers.map((number) => <Pressable key={number} onPress={() => removeNumber(number)} style={[styles.chip, { backgroundColor: rejected.includes(number) ? colors.dangerSurface : colors.accentMuted, borderColor: rejected.includes(number) ? colors.danger : colors.accent }]}><Text style={[styles.chipText, { color: rejected.includes(number) ? colors.danger : colors.accent }]}>{number} ×</Text></Pressable>) : <Text style={[styles.helper, { color: colors.muted }]}>{t("bet.addNumbersHint", { digits: numberWidth })}</Text>}</View>
				<View style={styles.slipActions}>{gameType === "two_d" ? <Pressable disabled={!selectedDraw} onPress={addRandomTwoDNumber} style={[styles.textAction, { borderColor: colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.textActionLabel, { color: colors.accent }]}>{t("bet.random")}</Text></Pressable> : null}<Pressable disabled={!numbers.length} onPress={clearSlip} style={[styles.textAction, { borderColor: colors.border }, !numbers.length && { opacity: 0.45 }]}><Text style={[styles.textActionLabel, { color: colors.mutedStrong }]}>{t("bet.clearSlip")}</Text></Pressable></View>
				{gameType === "two_d" ? <><Pressable disabled={!selectedDraw} onPress={() => setShowTwoDGrid((current) => !current)} style={[styles.browseButton, { backgroundColor: colors.surface, borderColor: colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.browseText, { color: colors.text }]}>{showTwoDGrid ? t("bet.hideAll") : t("bet.browseAll")}</Text><Text style={[styles.browseArrow, { color: colors.accent }]}>{showTwoDGrid ? "↑" : "↓"}</Text></Pressable>{showTwoDGrid ? <View style={styles.numberGrid}>{Array.from({ length: 100 }, (_, index) => String(index).padStart(2, "0")).map((number) => <Pressable key={number} onPress={() => toggleTwoDNumber(number)} style={[styles.gridNumber, { backgroundColor: numbers.includes(number) ? colors.accentMuted : colors.surface, borderColor: numbers.includes(number) ? colors.accent : colors.border }]}><Text style={[styles.gridNumberText, { color: numbers.includes(number) ? colors.accent : colors.text }]}>{number}</Text></Pressable>)}</View> : null}</> : null}
				<Text style={[styles.fieldLabel, { color: colors.text }]}>{t("bet.stakePerNumber")}</Text>
				<TextInput keyboardType="number-pad" onChangeText={(value) => { setStake(value.replace(/\D/g, "")); setReviewedKey(""); setRejected([]); }} placeholder="100" placeholderTextColor={colors.textSubtle} style={[styles.stakeInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={stake} />
				<View style={styles.stakeQuickPicks}>{[100, 500, 1_000, 5_000].map((quickStake) => <Pressable key={quickStake} onPress={() => { setStake(String(quickStake)); setReviewedKey(""); setRejected([]); }} style={({ pressed }) => [styles.stakeQuickPick, { backgroundColor: numericStake === quickStake ? colors.accentMuted : colors.surface, borderColor: numericStake === quickStake ? colors.accent : colors.border, opacity: pressed ? 0.72 : 1 }]}><Text style={{ color: numericStake === quickStake ? colors.accent : colors.text, fontSize: 12, fontWeight: "900" }}>{formatAmount(quickStake)}</Text></Pressable>)}</View>
				<Text style={[styles.helper, { color: colors.muted }]}>{t("bet.limitHint", { max: formatAmount(limits?.maxBet ?? 0), min: formatAmount(limits?.minBet ?? 0) })}</Text>
			</View>

			<View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}><Summary colors={colors} label={t("bet.numbers")} value={String(numbers.length)} /><Summary colors={colors} label={t("bet.totalStake")} value={formatAmount(totalStake)} /><Summary colors={colors} label={t("bet.potentialPerNumber")} value={formatAmount(numericStake * (limits?.defaultOdds ?? 0))} /></View>

			{error ? <Notice colors={colors} message={error} tone="error" /> : null}{success ? <Notice colors={colors} message={success} tone="success" /> : null}

			<Pressable disabled={!canReview || isReviewing || isPlacing} onPress={() => void review()} style={[styles.reviewButton, { backgroundColor: colors.card, borderColor: colors.border }, (!canReview || isReviewing || isPlacing) && { opacity: 0.5 }]}>{isReviewing ? <ActivityIndicator color={colors.accent} /> : <Text style={[styles.reviewText, { color: colors.text }]}>{t("bet.checkLimits")}</Text>}</Pressable>
			<Pressable disabled={!canPlace || isPlacing} onPress={place} style={[styles.placeButton, { backgroundColor: colors.accent }, (!canPlace || isPlacing) && { opacity: 0.48 }]}>{isPlacing ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.placeText, { color: colors.textOnAccent }]}>{t("bet.place", { count: numbers.length || "", suffix: numbers.length === 1 ? "" : "s" })}</Text>}</Pressable>
		</ScrollView>

		{numbers.length ? <View style={[styles.slipDock, { backgroundColor: colors.card, borderColor: colors.border }]}>
			<Pressable accessibilityLabel="Open bet slip review" onPress={() => setSlipOpen(true)} style={styles.slipDockSummary}>
				<Text style={[styles.slipDockLabel, { color: colors.textSubtle }]}>{t("bet.slipCount", { count: numbers.length, suffix: numbers.length === 1 ? "" : "S" })}</Text>
				<Text style={[styles.slipDockValue, { color: colors.text }]}>MMK {formatAmount(totalStake)}</Text>
			</Pressable>
			<Pressable accessibilityLabel="Review bet slip" onPress={() => setSlipOpen(true)} style={[styles.slipDockButton, { backgroundColor: colors.accent }]}>
				<Text style={[styles.slipDockButtonText, { color: colors.textOnAccent }]}>{t("bet.review")}</Text>
			</Pressable>
		</View> : null}

		<Modal animationType="slide" onRequestClose={() => setSlipOpen(false)} transparent visible={isSlipOpen}>
			<View style={styles.modalRoot}>
				<Pressable accessibilityLabel={t("common.close")} onPress={() => setSlipOpen(false)} style={styles.modalBackdrop} />
				<SafeAreaView edges={["bottom"]} style={[styles.slipSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
					<View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
					<View style={styles.sheetHeader}><View><Text style={[styles.methodLabel, { color: colors.textSubtle }]}>{t("bet.readyToReview")}</Text><Text style={[styles.sheetTitle, { color: colors.text }]}>{t("bet.yourSlip")}</Text></View><Pressable accessibilityLabel={t("common.close")} onPress={() => setSlipOpen(false)} style={[styles.sheetClose, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.sheetCloseText, { color: colors.mutedStrong }]}>{t("common.close")}</Text></Pressable></View>
					<View style={styles.sheetNumbers}>{numbers.map((number) => <Pressable accessibilityLabel={`Remove ${number} from bet slip`} key={number} onPress={() => removeNumber(number)} style={[styles.chip, { backgroundColor: rejected.includes(number) ? colors.dangerSurface : colors.accentMuted, borderColor: rejected.includes(number) ? colors.danger : colors.accent }]}><Text style={[styles.chipText, { color: rejected.includes(number) ? colors.danger : colors.accent }]}>{number} ×</Text></Pressable>)}</View>
					<View style={[styles.sheetSummary, { backgroundColor: colors.surface, borderColor: colors.border }]}><Summary colors={colors} label={t("bet.numbers")} value={String(numbers.length)} /><Summary colors={colors} label={t("bet.perNumber")} value={`MMK ${formatAmount(numericStake)}`} /><Summary colors={colors} label={t("bet.total")} value={`MMK ${formatAmount(totalStake)}`} /></View>
					{error ? <Notice colors={colors} message={error} tone="error" /> : null}{success ? <Notice colors={colors} message={success} tone="success" /> : null}
					<Pressable disabled={!canReview || isReviewing || isPlacing} onPress={() => void review()} style={[styles.reviewButton, { backgroundColor: colors.surface, borderColor: colors.border }, (!canReview || isReviewing || isPlacing) && { opacity: 0.5 }]}>{isReviewing ? <ActivityIndicator color={colors.accent} /> : <Text style={[styles.reviewText, { color: colors.text }]}>{t("bet.checkLimits")}</Text>}</Pressable>
					<Pressable disabled={!canPlace || isPlacing} onPress={place} style={[styles.placeButton, { backgroundColor: colors.accent }, (!canPlace || isPlacing) && { opacity: 0.48 }]}>{isPlacing ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.placeText, { color: colors.textOnAccent }]}>{t("bet.place", { count: numbers.length, suffix: numbers.length === 1 ? "" : "s" })}</Text>}</Pressable>
				</SafeAreaView>
			</View>
		</Modal>
	</SafeAreaView>;
}

function Choice({ active, colors, label, onPress }: { active: boolean; colors: AppPalette; label: string; onPress: () => void }) {
	return <Pressable onPress={onPress} style={[styles.choice, { backgroundColor: active ? colors.accentMuted : colors.card, borderColor: active ? colors.accent : colors.border }]}><Text style={[styles.choiceText, { color: active ? colors.accent : colors.text }]}>{label}</Text></Pressable>;
}

function Summary({ colors, label, value }: { colors: AppPalette; label: string; value: string }) {
	return <View style={{ flex: 1 }}><Text style={[styles.summaryLabel, { color: colors.textSubtle }]}>{label}</Text><Text numberOfLines={1} style={[styles.summaryValue, { color: colors.text }]}>{value}</Text></View>;
}

function Notice({ colors, message, tone }: { colors: AppPalette; message: string; tone: "error" | "success" }) {
	const color = tone === "error" ? colors.danger : colors.accent;
	return <View style={[styles.notice, { backgroundColor: tone === "error" ? colors.dangerSurface : colors.accentMuted, borderColor: color }]}><Text style={[styles.noticeText, { color }]}>{message}</Text></View>;
}

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	contentWithSlipDock: { paddingBottom: 124 },
	eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2 },
	title: { fontSize: 28, fontWeight: "900", letterSpacing: -0.7, marginTop: -7 },
	subtitle: { fontSize: 13, lineHeight: 19 },
	balanceCard: { borderRadius: appRadius.surface, borderWidth: 1, padding: 15 },
	balanceLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.9 },
	balanceValue: { fontSize: 25, fontWeight: "900", marginTop: 5 },
	switch: { flexDirection: "row", gap: 9 },
	choice: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flex: 1, minHeight: 48, justifyContent: "center" },
	choiceText: { fontSize: 15, fontWeight: "900" },
	panel: { borderRadius: appRadius.card, borderWidth: 1, gap: 12, padding: 16 },
	sectionTitle: { fontSize: 17, fontWeight: "900" },
	helper: { fontSize: 12, lineHeight: 18 },
	drawList: { gap: 8 },
	drawOption: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", padding: 13 },
	drawName: { fontSize: 14, fontWeight: "900" },
	openTag: { fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
	methodDisplay: { alignItems: "flex-end", borderRadius: appRadius.control, borderWidth: 1, flexDirection: "row", gap: 10, padding: 13 },
	methodLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
	methodNumber: { fontSize: 30, fontWeight: "900", letterSpacing: 2, marginTop: 3 },
	clearInput: { alignItems: "center", borderBottomWidth: 1, justifyContent: "center", minHeight: 42, minWidth: 44, paddingBottom: 4 },
	clearInputText: { fontSize: 12, fontWeight: "900" },
	methodInputWrap: { flex: 1, gap: 7, minWidth: 0 },
	methodNumberInput: { borderRadius: appRadius.control, borderWidth: 1, flex: 1, fontSize: 24, fontWeight: "900", letterSpacing: 2, minHeight: 50, paddingHorizontal: 12 },
	previewCard: { borderRadius: appRadius.control, borderWidth: 1, gap: 11, padding: 12 },
	previewHeader: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
	previewTitle: { fontSize: 14, fontWeight: "900", marginTop: 3 },
	previewAdd: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 39, paddingHorizontal: 12 },
	previewAddText: { fontSize: 12, fontWeight: "900" },
	previewNumbers: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: 6 },
	previewChip: { borderRadius: appRadius.pill, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 5 },
	previewChipText: { fontSize: 12, fontWeight: "900" },
	slipActions: { flexDirection: "row", gap: 12, justifyContent: "flex-end" },
	textAction: { borderBottomWidth: 1, paddingBottom: 3 },
	textActionLabel: { fontSize: 11, fontWeight: "900" },
	browseButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 46, paddingHorizontal: 13 },
	browseText: { fontSize: 13, fontWeight: "900" },
	browseArrow: { fontSize: 18, fontWeight: "900" },
	numberGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
	gridNumber: { alignItems: "center", borderRadius: 10, borderWidth: 1, height: 40, justifyContent: "center", width: "18.5%" },
	gridNumberText: { fontSize: 13, fontWeight: "900" },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, minHeight: 28 },
	chip: { borderRadius: appRadius.pill, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7 },
	chipText: { fontSize: 13, fontWeight: "900" },
	fieldLabel: { fontSize: 13, fontWeight: "900", marginTop: 3 },
	stakeInput: { borderRadius: appRadius.control, borderWidth: 1, fontSize: 18, fontWeight: "900", minHeight: 50, paddingHorizontal: 14 },
	stakeQuickPicks: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	stakeQuickPick: { alignItems: "center", borderRadius: appRadius.pill, borderWidth: 1, minHeight: 36, justifyContent: "center", paddingHorizontal: 13 },
	summary: { borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row", gap: 10, padding: 14 },
	summaryLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.7 },
	summaryValue: { fontSize: 14, fontWeight: "900", marginTop: 5 },
	notice: { borderRadius: appRadius.surface, borderWidth: 1, padding: 13 },
	noticeText: { fontSize: 13, fontWeight: "800", lineHeight: 19 },
	reviewButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 52 },
	reviewText: { fontSize: 15, fontWeight: "900" },
	placeButton: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 54 },
	placeText: { fontSize: 15, fontWeight: "900" },
	slipDock: { alignItems: "center", borderRadius: appRadius.surface, borderWidth: 1, bottom: 12, elevation: 8, flexDirection: "row", gap: 10, left: 20, minHeight: 68, padding: 10, position: "absolute", right: 20, shadowColor: "#000", shadowOffset: { height: 8, width: 0 }, shadowOpacity: 0.14, shadowRadius: 18 },
	slipDockSummary: { flex: 1, gap: 3, minWidth: 0, paddingHorizontal: 3 },
	slipDockLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.7 },
	slipDockValue: { fontSize: 19, fontWeight: "900" },
	slipDockButton: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 46, minWidth: 88, paddingHorizontal: 13 },
	slipDockButtonText: { fontSize: 13, fontWeight: "900" },
	modalRoot: { backgroundColor: "rgba(0, 0, 0, 0.36)", flex: 1, justifyContent: "flex-end" },
	modalBackdrop: { flex: 1 },
	slipSheet: { borderTopLeftRadius: appRadius.surface, borderTopRightRadius: appRadius.surface, borderWidth: 1, gap: 13, padding: 20 },
	sheetHandle: { alignSelf: "center", borderRadius: appRadius.pill, height: 4, marginBottom: 1, width: 38 },
	sheetHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
	sheetTitle: { fontSize: 21, fontWeight: "900", marginTop: 3 },
	sheetClose: { alignItems: "center", borderRadius: appRadius.pill, borderWidth: 1, justifyContent: "center", minHeight: 34, paddingHorizontal: 11 },
	sheetCloseText: { fontSize: 11, fontWeight: "900" },
	sheetNumbers: { flexDirection: "row", flexWrap: "wrap", gap: 8, maxHeight: 130 },
	sheetSummary: { borderRadius: appRadius.control, borderWidth: 1, flexDirection: "row", gap: 10, padding: 13 },
} as const;
