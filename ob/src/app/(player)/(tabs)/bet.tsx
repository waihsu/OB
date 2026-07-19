import { useCallback, useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MAX_BET_NUMBERS_PER_BATCH, expandTwoDPattern, TWO_D_PATTERNS, type TwoDPatternKind } from "shared";
import { ApiError, playerApiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

type GameType = "three_d" | "two_d";
type Draw = { closeAt: string; gameType: GameType; id: string; name: string; openAt: string; status: string };
type Dashboard = { player?: { walletBalance?: number | null } };
type BetLimit = { defaultOdds: number; maxBet: number; minBet: number; perNumberCap: number };
type NumberLimit = { effectiveMaxBet?: number; isBlocked: boolean; number: string; remainingStake?: number };
type BetReceipt = { entries: { bet: { id: string; number: string } }[]; wallet: { balance: number } };
type RecentBet = { number: string };

const formatAmount = (amount: number) => new Intl.NumberFormat("en-US").format(amount);
const reviewKey = (drawId: string, amount: number, numbers: string[]) => JSON.stringify({ amount, drawId, numbers: [...numbers].sort() });
const twoDMethodLabels: Record<TwoDPatternKind, string> = {
	back: "ပိတ်", brake: "ဘရိတ်", direct: "ဒဲ့", double: "အပူး", evenEven: "စုံစုံ", evenOdd: "စုံမ", front: "ထိပ်", oddEven: "မစုံ", oddOdd: "မမ", reverse: "အပြန်", round: "ပတ်",
};
const twoDMethodHints: Record<TwoDPatternKind, string> = {
	back: "5 → 05 … 95", brake: "5 → ပေါင်းလဒ် 5", direct: "12 → 12", double: "00, 11 … 99", evenEven: "စုံ + စုံ", evenOdd: "စုံ + မ", front: "5 → 50 … 59", oddEven: "မ + စုံ", oddOdd: "မ + မ", reverse: "12 → 12, 21", round: "5 → ထိပ် + ပိတ်",
};

const twoDPatternError = (error: "inputNotAllowed" | "oneDigitRequired" | "twoDigitsRequired") => ({
	inputNotAllowed: "ဒီထိုးနည်းအတွက် ဂဏန်းမလိုပါ။",
	oneDigitRequired: "ဒီထိုးနည်းအတွက် ဂဏန်းတစ်လုံးထည့်ပါ။",
	twoDigitsRequired: "ဒီထိုးနည်းအတွက် ဂဏန်းနှစ်လုံးထည့်ပါ။",
})[error];

export default function BetScreen() {
	const colors = useAppTheme();
	const [dashboard, setDashboard] = useState<Dashboard | null>(null);
	const [draws, setDraws] = useState<Draw[]>([]);
	const [limits, setLimits] = useState<BetLimit | null>(null);
	const [gameType, setGameType] = useState<GameType>("two_d");
	const [selectedDrawId, setSelectedDrawId] = useState("");
	const [numberInput, setNumberInput] = useState("");
	const [twoDInput, setTwoDInput] = useState("");
	const [twoDMethod, setTwoDMethod] = useState<TwoDPatternKind>("direct");
	const [twoDMethodError, setTwoDMethodError] = useState<string | null>(null);
	const [recentTwoDNumbers, setRecentTwoDNumbers] = useState<string[]>([]);
	const [showTwoDGrid, setShowTwoDGrid] = useState(false);
	const [numbers, setNumbers] = useState<string[]>([]);
	const [stake, setStake] = useState("100");
	const [reviewedKey, setReviewedKey] = useState("");
	const [rejected, setRejected] = useState<string[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isReviewing, setIsReviewing] = useState(false);
	const [isPlacing, setIsPlacing] = useState(false);

	// The API decides whether a draw is open. The client must not close a market from its
	// own device clock, which can be wrong or intentionally changed.
	const openDraws = useMemo(() => draws.filter((draw) => draw.status === "open"), [draws]);
	const visibleDraws = useMemo(() => openDraws.filter((draw) => draw.gameType === gameType), [gameType, openDraws]);
	const selectedDraw = visibleDraws.find((draw) => draw.id === selectedDrawId) ?? visibleDraws[0];
	const numberWidth = gameType === "three_d" ? 3 : 2;
	const numericStake = Number(stake || 0);
	const balance = dashboard?.player?.walletBalance ?? 0;
	const totalStake = numericStake * numbers.length;
	const currentReviewKey = reviewKey(selectedDraw?.id ?? "", numericStake, numbers);
	const twoDPreview = useMemo(() => expandTwoDPattern(twoDMethod, twoDInput), [twoDInput, twoDMethod]);
	const quickTwoDNumbers = useMemo(() => [...new Set([...recentTwoDNumbers, "07", "11", "22", "77", "09", "18", "27", "36"])].slice(0, 12), [recentTwoDNumbers]);
	const canReview = Boolean(selectedDraw && numbers.length && numericStake >= (limits?.minBet ?? 1) && totalStake <= balance);
	const canPlace = canReview && reviewedKey === currentReviewKey && rejected.length === 0 && !isReviewing;

	const load = useCallback(async (refresh = false) => {
		if (refresh) setIsRefreshing(true); else setIsLoading(true);
		setError(null);
		try {
			const [nextDashboard, nextDraws, nextLimits, nextBets] = await Promise.all([
				playerApiFetch<Dashboard>("/player/dashboard"),
				playerApiFetch<Draw[]>("/player/draws?limit=30"),
				playerApiFetch<BetLimit>(`/player/bet-limits/active/${gameType}`),
				playerApiFetch<RecentBet[]>("/player/bets?limit=30"),
			]);
			setDashboard(nextDashboard);
			setDraws(nextDraws);
			setLimits(nextLimits);
			setRecentTwoDNumbers([...new Set(nextBets.map((bet) => bet.number).filter((number) => /^\d{2}$/.test(number)))].slice(0, 8));
		} catch (caught) {
			if (caught instanceof ApiError && caught.status === 401) await authClient.signOut();
			setError(caught instanceof Error ? caught.message : "Unable to load betting markets.");
		} finally {
			setIsLoading(false);
			setIsRefreshing(false);
		}
	}, [gameType]);

	useEffect(() => {
		const timer = setTimeout(() => void load(), 0);
		return () => clearTimeout(timer);
	}, [load]);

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
	};

	const addNumber = () => {
		const next = numberInput.replace(/\D/g, "").slice(0, numberWidth).padStart(numberWidth, "0");
		if (numbers.length >= MAX_BET_NUMBERS_PER_BATCH) {
			setError(`A bet slip can contain up to ${MAX_BET_NUMBERS_PER_BATCH} numbers.`);
			return;
		}
		if (next.length !== numberWidth || numbers.includes(next)) return;
		setNumbers((current) => [...current, next].sort());
		setNumberInput("");
		setReviewedKey("");
		setRejected([]);
	};

	const chooseTwoDMethod = (method: TwoDPatternKind) => {
		const definition = TWO_D_PATTERNS.find((pattern) => pattern.kind === method);
		setTwoDMethod(method);
		setTwoDMethodError(null);
		if (definition?.inputMode === "none") setTwoDInput("");
	};

	const addTwoDPreview = () => {
		if (!selectedDraw) {
			setTwoDMethodError("အရင်ဆုံး ဖွင့်ထားသော 2D market ကိုရွေးပါ။");
			return;
		}
		if (!twoDPreview.ok) {
			setTwoDMethodError(twoDPatternError(twoDPreview.error));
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
	};

	const toggleTwoDNumber = (number: string) => {
		if (numbers.includes(number)) {
			setNumbers((current) => current.filter((item) => item !== number));
		} else if (numbers.length >= MAX_BET_NUMBERS_PER_BATCH) {
			setError(`A bet slip can contain up to ${MAX_BET_NUMBERS_PER_BATCH} numbers.`);
			return;
		} else {
			setNumbers((current) => [...current, number].sort());
		}
		setReviewedKey("");
		setRejected([]);
	};

	const addRandomTwoDNumber = () => {
		if (!selectedDraw) return;
		const number = Math.floor(Math.random() * 100).toString().padStart(2, "0");
		toggleTwoDNumber(number);
	};

	const review = async () => {
		if (!selectedDraw || !canReview) return;
		setError(null);
		setSuccess(null);
		setIsReviewing(true);
		try {
			const rows = await playerApiFetch<NumberLimit[]>("/player/bet-limits/numbers/batch", {
				body: JSON.stringify({ drawId: selectedDraw.id, numbers }),
				method: "POST",
			});
			const invalid = rows.filter((row) => row.isBlocked || numericStake > (row.effectiveMaxBet ?? limits?.maxBet ?? 0) || numericStake > (row.remainingStake ?? limits?.perNumberCap ?? 0)).map((row) => row.number);
			setRejected(invalid);
			setReviewedKey(currentReviewKey);
			if (invalid.length) setError(`${invalid.join(", ")} cannot be placed at this stake. Remove or change these numbers.`);
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "Unable to validate the selected numbers.");
		} finally {
			setIsReviewing(false);
		}
	};

	const place = () => {
		if (!selectedDraw || !canPlace || isPlacing) return;
		Alert.alert("Place bets?", `${numbers.length} number${numbers.length === 1 ? "" : "s"} × ${formatAmount(numericStake)} = ${formatAmount(totalStake)}`, [
			{ style: "cancel", text: "Review again" },
			{ text: "Place bets", onPress: () => void confirmPlace() },
		]);
	};

	const confirmPlace = async () => {
		if (!selectedDraw) return;
		setIsPlacing(true);
		setError(null);
		try {
			const receipt = await playerApiFetch<BetReceipt>("/player/bets/batch", {
				body: JSON.stringify({
					amount: numericStake,
					drawId: selectedDraw.id,
					idempotencyKey: `ob-mobile-bets-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
					numbers,
				}),
				method: "POST",
			});
			setSuccess(`${receipt.entries.length} ticket${receipt.entries.length === 1 ? "" : "s"} placed. Approved balance: ${formatAmount(receipt.wallet.balance)}.`);
			setNumbers([]);
			setReviewedKey("");
			setRejected([]);
			await load(true);
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "Bets could not be placed. Your balance was not changed.");
		} finally {
			setIsPlacing(false);
		}
	};

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
		<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl onRefresh={() => void load(true)} refreshing={isRefreshing} tintColor={colors.accent} />}>
			<Text style={[styles.eyebrow, { color: colors.accent }]}>BET SLIP</Text>
			<Text style={[styles.title, { color: colors.text }]}>Choose your numbers</Text>
			<Text style={[styles.subtitle, { color: colors.muted }]}>Limits, draw status, and your approved balance are checked by the server before placement.</Text>

			<View style={[styles.balanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.balanceLabel, { color: colors.textSubtle }]}>AVAILABLE BALANCE</Text><Text style={[styles.balanceValue, { color: colors.text }]}>{formatAmount(balance)}</Text></View>

			<View style={styles.switch}><Choice active={gameType === "two_d"} colors={colors} label="2D" onPress={() => changeGame("two_d")} /><Choice active={gameType === "three_d"} colors={colors} label="3D" onPress={() => changeGame("three_d")} /></View>

			<View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
				<Text style={[styles.sectionTitle, { color: colors.text }]}>Open market</Text>
				{isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : null}
				{!isLoading && visibleDraws.length === 0 ? <Text style={[styles.helper, { color: colors.muted }]}>No open {gameType === "two_d" ? "2D" : "3D"} market right now.</Text> : null}
				<View style={styles.drawList}>{visibleDraws.map((draw) => <Pressable key={draw.id} onPress={() => { setSelectedDrawId(draw.id); setReviewedKey(""); setRejected([]); }} style={[styles.drawOption, { backgroundColor: selectedDraw?.id === draw.id ? colors.accentMuted : colors.surface, borderColor: selectedDraw?.id === draw.id ? colors.accent : colors.border }]}><View><Text style={[styles.drawName, { color: colors.text }]}>{draw.name}</Text><Text style={[styles.helper, { color: colors.muted }]}>Closes {new Date(draw.closeAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</Text></View><Text style={[styles.openTag, { color: colors.accent }]}>OPEN</Text></Pressable>)}</View>
			</View>

			<View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
				<Text style={[styles.sectionTitle, { color: colors.text }]}>Numbers and stake</Text>
				{gameType === "two_d" ? <>
					<Text style={[styles.helper, { color: colors.muted }]}>ဂဏန်းထည့်ပြီး ထိုးနည်းရွေးပါ။ အောက်မှာ ထွက်လာမယ့် tickets ကို စစ်ပြီးမှ slip ထဲထည့်ပါ။</Text>
					<View style={[styles.methodDisplay, { backgroundColor: colors.surface, borderColor: colors.border }]}>
						<View><Text style={[styles.methodLabel, { color: colors.textSubtle }]}>CURRENT INPUT</Text><Text style={[styles.methodNumber, { color: colors.text }]}>{twoDInput || "--"}</Text></View>
						<Pressable disabled={!twoDInput} onPress={() => { setTwoDInput(""); setTwoDMethodError(null); }} style={[styles.clearInput, { borderColor: colors.border }, !twoDInput && { opacity: 0.45 }]}><Text style={[styles.clearInputText, { color: colors.mutedStrong }]}>Clear</Text></Pressable>
					</View>
					<View style={styles.keypad}>{["1", "2", "3", "4", "5", "6", "7", "8", "9", "←", "0", "⌫"].map((key) => <Pressable disabled={!selectedDraw} key={key} onPress={() => {
						if (key === "←") { setTwoDInput(""); setTwoDMethodError(null); return; }
						if (key === "⌫") { setTwoDInput((current) => current.slice(0, -1)); setTwoDMethodError(null); return; }
						setTwoDInput((current) => current.length >= 2 ? key : `${current}${key}`); setTwoDMethodError(null);
					}} style={[styles.keypadKey, { backgroundColor: colors.surface, borderColor: colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.keypadText, { color: colors.text }]}>{key}</Text></Pressable>)}</View>
					<Text style={[styles.fieldLabel, { color: colors.text }]}>2D betting method</Text>
					<View style={styles.methodGrid}>{TWO_D_PATTERNS.map((method) => <Pressable disabled={!selectedDraw} key={method.kind} onPress={() => chooseTwoDMethod(method.kind)} style={[styles.methodOption, { backgroundColor: twoDMethod === method.kind ? colors.accentMuted : colors.surface, borderColor: twoDMethod === method.kind ? colors.accent : colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.methodOptionTitle, { color: twoDMethod === method.kind ? colors.accent : colors.text }]}>{twoDMethodLabels[method.kind]}</Text><Text numberOfLines={1} style={[styles.methodOptionHint, { color: colors.muted }]}>{twoDMethodHints[method.kind]}</Text></Pressable>)}</View>
					<View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
						<View style={styles.previewHeader}><View><Text style={[styles.methodLabel, { color: colors.textSubtle }]}>METHOD PREVIEW</Text><Text style={[styles.previewTitle, { color: colors.text }]}>{twoDMethodLabels[twoDMethod]} {twoDPreview.ok ? `· ${twoDPreview.numbers.length} tickets` : ""}</Text></View><Pressable disabled={!twoDPreview.ok || !selectedDraw} onPress={addTwoDPreview} style={[styles.previewAdd, { backgroundColor: colors.accent }, (!twoDPreview.ok || !selectedDraw) && { opacity: 0.45 }]}><Text style={[styles.previewAddText, { color: colors.textOnAccent }]}>Add to slip</Text></Pressable></View>
						{twoDPreview.ok ? <View style={styles.previewNumbers}>{twoDPreview.numbers.slice(0, 24).map((number) => <View key={number} style={[styles.previewChip, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.previewChipText, { color: colors.text }]}>{number}</Text></View>)}{twoDPreview.numbers.length > 24 ? <Text style={[styles.helper, { color: colors.muted }]}>+{twoDPreview.numbers.length - 24} more</Text> : null}</View> : <Text style={[styles.helper, { color: colors.muted }]}>{twoDPatternError(twoDPreview.error)}</Text>}
					</View>
					{twoDMethodError ? <Notice colors={colors} message={twoDMethodError} tone="error" /> : null}
					<View style={styles.pickHeader}><Text style={[styles.fieldLabel, { color: colors.text }]}>Quick picks</Text><View style={styles.pickActions}><Pressable disabled={!selectedDraw} onPress={addRandomTwoDNumber} style={[styles.textAction, { borderColor: colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.textActionLabel, { color: colors.accent }]}>Random</Text></Pressable><Pressable disabled={!numbers.length} onPress={() => { setNumbers([]); setReviewedKey(""); setRejected([]); }} style={[styles.textAction, { borderColor: colors.border }, !numbers.length && { opacity: 0.45 }]}><Text style={[styles.textActionLabel, { color: colors.mutedStrong }]}>Clear slip</Text></Pressable></View></View>
					<View style={styles.quickNumbers}>{quickTwoDNumbers.map((number) => <Pressable disabled={!selectedDraw} key={number} onPress={() => toggleTwoDNumber(number)} style={[styles.quickNumber, { backgroundColor: numbers.includes(number) ? colors.accentMuted : colors.surface, borderColor: numbers.includes(number) ? colors.accent : colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.quickNumberText, { color: numbers.includes(number) ? colors.accent : colors.text }]}>{number}</Text></Pressable>)}</View>
					<Pressable disabled={!selectedDraw} onPress={() => setShowTwoDGrid((current) => !current)} style={[styles.browseButton, { backgroundColor: colors.surface, borderColor: colors.border }, !selectedDraw && { opacity: 0.45 }]}><Text style={[styles.browseText, { color: colors.text }]}>{showTwoDGrid ? "Hide all 00–99" : "Browse all 00–99"}</Text><Text style={[styles.browseArrow, { color: colors.accent }]}>{showTwoDGrid ? "↑" : "↓"}</Text></Pressable>
					{showTwoDGrid ? <View style={styles.numberGrid}>{Array.from({ length: 100 }, (_, index) => String(index).padStart(2, "0")).map((number) => <Pressable key={number} onPress={() => toggleTwoDNumber(number)} style={[styles.gridNumber, { backgroundColor: numbers.includes(number) ? colors.accentMuted : colors.surface, borderColor: numbers.includes(number) ? colors.accent : colors.border }]}><Text style={[styles.gridNumberText, { color: numbers.includes(number) ? colors.accent : colors.text }]}>{number}</Text></Pressable>)}</View> : null}
				</> : <View style={styles.inputRow}><TextInput keyboardType="number-pad" maxLength={numberWidth} onChangeText={(value) => { setNumberInput(value.replace(/\D/g, "").slice(0, numberWidth)); setReviewedKey(""); }} placeholder="000" placeholderTextColor={colors.textSubtle} style={[styles.numberInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={numberInput} /><Pressable disabled={numberInput.length !== numberWidth || !selectedDraw} onPress={addNumber} style={[styles.addButton, { backgroundColor: colors.accent }, (numberInput.length !== numberWidth || !selectedDraw) && { opacity: 0.45 }]}><Text style={[styles.addText, { color: colors.textOnAccent }]}>Add</Text></Pressable></View>}
				<View style={styles.chips}>{numbers.length ? numbers.map((number) => <Pressable key={number} onPress={() => { setNumbers((current) => current.filter((item) => item !== number)); setReviewedKey(""); setRejected([]); }} style={[styles.chip, { backgroundColor: rejected.includes(number) ? colors.dangerSurface : colors.accentMuted, borderColor: rejected.includes(number) ? colors.danger : colors.accent }]}><Text style={[styles.chipText, { color: rejected.includes(number) ? colors.danger : colors.accent }]}>{number} ×</Text></Pressable>) : <Text style={[styles.helper, { color: colors.muted }]}>Add one or more {numberWidth}-digit numbers.</Text>}</View>
				<Text style={[styles.fieldLabel, { color: colors.text }]}>Stake per number</Text>
				<TextInput keyboardType="number-pad" onChangeText={(value) => { setStake(value.replace(/\D/g, "")); setReviewedKey(""); setRejected([]); }} placeholder="100" placeholderTextColor={colors.textSubtle} style={[styles.stakeInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={stake} />
				<Text style={[styles.helper, { color: colors.muted }]}>Minimum {formatAmount(limits?.minBet ?? 0)} · Maximum per number {formatAmount(limits?.maxBet ?? 0)}</Text>
			</View>

			<View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}><Summary colors={colors} label="Numbers" value={String(numbers.length)} /><Summary colors={colors} label="Total stake" value={formatAmount(totalStake)} /><Summary colors={colors} label="Potential / number" value={formatAmount(numericStake * (limits?.defaultOdds ?? 0))} /></View>

			{error ? <Notice colors={colors} message={error} tone="error" /> : null}{success ? <Notice colors={colors} message={success} tone="success" /> : null}

			<Pressable disabled={!canReview || isReviewing || isPlacing} onPress={() => void review()} style={[styles.reviewButton, { backgroundColor: colors.card, borderColor: colors.border }, (!canReview || isReviewing || isPlacing) && { opacity: 0.5 }]}>{isReviewing ? <ActivityIndicator color={colors.accent} /> : <Text style={[styles.reviewText, { color: colors.text }]}>Check server limits</Text>}</Pressable>
			<Pressable disabled={!canPlace || isPlacing} onPress={place} style={[styles.placeButton, { backgroundColor: colors.accent }, (!canPlace || isPlacing) && { opacity: 0.48 }]}>{isPlacing ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.placeText, { color: colors.textOnAccent }]}>Place {numbers.length || ""} bet{numbers.length === 1 ? "" : "s"}</Text>}</Pressable>
		</ScrollView>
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
	inputRow: { flexDirection: "row", gap: 9 },
	numberInput: { borderRadius: appRadius.control, borderWidth: 1, flex: 1, fontSize: 22, fontWeight: "900", minHeight: 52, paddingHorizontal: 14 },
	addButton: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minWidth: 78 },
	addText: { fontSize: 14, fontWeight: "900" },
	methodDisplay: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", padding: 13 },
	methodLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
	methodNumber: { fontSize: 30, fontWeight: "900", letterSpacing: 2, marginTop: 3 },
	clearInput: { borderBottomWidth: 1, paddingBottom: 4 },
	clearInputText: { fontSize: 12, fontWeight: "900" },
	keypad: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
	keypadKey: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, height: 47, justifyContent: "center", width: "23%" },
	keypadText: { fontSize: 17, fontWeight: "900" },
	methodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	methodOption: { borderRadius: appRadius.control, borderWidth: 1, minHeight: 58, padding: 9, width: "31%" },
	methodOptionTitle: { fontSize: 13, fontWeight: "900" },
	methodOptionHint: { fontSize: 9, marginTop: 4 },
	previewCard: { borderRadius: appRadius.control, borderWidth: 1, gap: 11, padding: 12 },
	previewHeader: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
	previewTitle: { fontSize: 14, fontWeight: "900", marginTop: 3 },
	previewAdd: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 39, paddingHorizontal: 12 },
	previewAddText: { fontSize: 12, fontWeight: "900" },
	previewNumbers: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: 6 },
	previewChip: { borderRadius: appRadius.pill, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 5 },
	previewChipText: { fontSize: 12, fontWeight: "900" },
	pickHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginTop: 3 },
	pickActions: { flexDirection: "row", gap: 7 },
	textAction: { borderBottomWidth: 1, paddingBottom: 3 },
	textActionLabel: { fontSize: 11, fontWeight: "900" },
	quickNumbers: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
	quickNumber: { alignItems: "center", borderRadius: appRadius.pill, borderWidth: 1, minWidth: 44, paddingHorizontal: 10, paddingVertical: 7 },
	quickNumberText: { fontSize: 13, fontWeight: "900" },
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
	summary: { borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row", gap: 10, padding: 14 },
	summaryLabel: { fontSize: 9, fontWeight: "900", letterSpacing: 0.7 },
	summaryValue: { fontSize: 14, fontWeight: "900", marginTop: 5 },
	notice: { borderRadius: appRadius.surface, borderWidth: 1, padding: 13 },
	noticeText: { fontSize: 13, fontWeight: "800", lineHeight: 19 },
	reviewButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 52 },
	reviewText: { fontSize: 15, fontWeight: "900" },
	placeButton: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 54 },
	placeText: { fontSize: 15, fontWeight: "900" },
} as const;
