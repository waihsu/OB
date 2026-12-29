import { router, type Href } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo } from "react";
import {
	ActivityIndicator,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/i18n/language";
import { useHomeDashboardQuery, useHomeRealtime } from "@/features/home/hooks/use-home-dashboard";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

const greetingKeyForNow = () => {
	const hour = new Date().getHours();
	if (hour < 12) return "home.goodMorning";
	if (hour < 18) return "home.goodAfternoon";
	return "home.goodEvening";
};

const liveDigits = (value: string) => (/^\d{2}$/.test(value) ? value.split("") : [value]);
type LiveFeedState = "error" | "holiday" | "live" | "loading" | "pending" | "result_pending" | "waiting" | "weekend";

const getLiveFeedState = ({ error, isLoading, marketState, value }: { error: string | null; isLoading: boolean; marketState?: LiveFeedState; value?: string }) => {
	if (marketState && marketState !== "live") return marketState;
	if (/^\d{2}$/.test(value ?? "")) return "live" as const;
	if (isLoading) return "loading" as const;
	if (error) return "error" as const;
	return "waiting" as const;
};

// This feature owns the player dashboard query and server-authoritative live data.
export default function HomeScreen() {
	const { data: session } = authClient.useSession();
	const colors = useAppTheme();
	const { t } = useLanguage();
	const dashboardQuery = useHomeDashboardQuery();
	useHomeRealtime();
	const dashboard = dashboardQuery.data ?? null;
	const error = dashboardQuery.error instanceof Error ? dashboardQuery.error.message : null;
	const playerName = dashboard?.player?.name ?? session?.user.name ?? "Player";
	const initial = useMemo(() => playerName.trim().charAt(0).toUpperCase() || "P", [playerName]);
	const liveValue = dashboard?.thaiStockLive?.live?.twod;
	const sourceTime = dashboard?.thaiStockLive?.live?.time;
	const liveFeedState = getLiveFeedState({ error, isLoading: dashboardQuery.isLoading, marketState: dashboard?.marketStatus?.state, value: liveValue });
	const balanceLabel = dashboard
		? `MMK ${formatAmount(dashboard.player?.walletBalance)}`
		: dashboardQuery.isLoading
			? "Loading…"
			: "Unavailable";

	return (
		<SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={["top"]}>
			<ScrollView
				contentContainerStyle={styles.content}
				refreshControl={<RefreshControl onRefresh={() => void dashboardQuery.refetch()} refreshing={dashboardQuery.isRefetching} tintColor={colors.accent} />}
			>
				<View style={[styles.headerBackdrop, { backgroundColor: colors.accentMuted }]} />
				<View style={styles.topBar}>
					<View style={styles.greetingBlock}>
						<Text style={[styles.eyebrow, { color: colors.accent }]}>OB 2D / 3D</Text>
						<Text style={[styles.greeting, { color: colors.mutedStrong }]}>{t(greetingKeyForNow())}</Text>
						<Text numberOfLines={1} style={[styles.playerName, { color: colors.text }]}>{playerName}</Text>
					</View>
					<View style={[styles.avatar, { backgroundColor: colors.accentMuted, borderColor: colors.borderStrong }]}>
						<Text style={[styles.avatarText, { color: colors.accent }]}>{initial}</Text>
					</View>
				</View>
				<Text style={[styles.subtitle, { color: colors.muted }]}>{t("home.balanceHint")}</Text>

				<View style={[styles.balanceCard, { backgroundColor: colors.accent, borderRadius: appRadius.card }]}>
					<View style={styles.balanceHalo} />
					<View style={styles.balanceHeader}>
					<Text style={[styles.cardLabel, { color: colors.textOnAccent }]}>{t("home.availableBalance")}</Text>
						<View style={styles.approvedPill}>
							<Text style={[styles.approvedText, { color: colors.textOnAccent }]}>✓ Approved</Text>
						</View>
					</View>
					<Text style={[styles.balance, { color: colors.textOnAccent }]}>{balanceLabel}</Text>
					<Text style={[styles.cardHint, { color: colors.textOnAccent }]}>{t("home.balanceHint")}</Text>
					<Pressable accessibilityRole="button" onPress={() => router.push("/wallet" as Href)} style={({ pressed }) => [styles.walletLink, pressed && styles.pressed]}>
						<Text style={[styles.walletLinkText, { color: colors.textOnAccent }]}>{t("home.manageWallet")}</Text>
						<Text style={[styles.walletLinkArrow, { color: colors.textOnAccent }]}>→</Text>
					</Pressable>
				</View>

				<View style={[styles.liveCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<View style={[styles.liveArc, { borderColor: colors.accentMuted }]} />
					<View style={styles.row}>
						<Text style={[styles.liveTitle, { color: colors.mutedStrong }]}>{t("home.latestSet")}</Text>
						<LivePill colors={colors} state={liveFeedState} t={t} />
					</View>
					{liveFeedState === "live" && liveValue ? <>
						<View accessibilityLabel={`Latest SET 2D is ${liveValue}`} style={styles.digitRow}>
							{liveDigits(liveValue).map((digit, index) => (
								<View key={`${digit}-${index}`} style={[styles.digitTile, { backgroundColor: colors.accentMuted, borderColor: colors.border }]}>
									<Text style={[styles.digit, { color: colors.live }]}>{digit}</Text>
								</View>
							))}
						</View>
						<View style={styles.liveMeta}>
							<View style={styles.verifiedRow}>
								<View style={[styles.verifiedMark, { backgroundColor: colors.accentMuted }]}><Text style={[styles.verifiedMarkText, { color: colors.accent }]}>✓</Text></View>
								<Text style={[styles.verifiedText, { color: colors.muted }]}>{t("home.verified")}</Text>
							</View>
							<Text style={[styles.updatedText, { color: colors.textSubtle }]}>{sourceTime ? t("home.updated", { time: sourceTime }) : t("home.verified")}</Text>
						</View>
					</> : <LiveFeedFallback colors={colors} holidayName={dashboard?.marketStatus?.holidayName} onRetry={() => void dashboardQuery.refetch()} state={liveFeedState} t={t} />}
					<Pressable accessibilityRole="button" onPress={() => router.push("/(player)/results" as Href)} style={({ pressed }) => [styles.resultsLink, { borderColor: colors.border }, pressed && styles.pressed]}>
						<Text style={[styles.resultsLinkText, { color: colors.text }]}>{t("home.viewResults")}</Text>
						<Text style={[styles.resultsLinkArrow, { color: colors.accent }]}>→</Text>
					</Pressable>
				</View>

				<View style={styles.metrics}>
					<Metric colors={colors} icon="confirmation_number" label={t("home.todayTickets")} value={dashboard ? dashboard.summary?.todayTicketCount ?? 0 : "—"} />
					<Metric colors={colors} icon="pending_actions" label={t("home.pendingStake")} value={dashboard ? `MMK ${formatAmount(dashboard.summary?.pendingStake)}` : "—"} />
					<Metric colors={colors} icon="account_balance" label={t("home.potentialPayout")} value={dashboard ? `MMK ${formatAmount(dashboard.summary?.potentialPayout)}` : "—"} />
				</View>

				<Pressable accessibilityRole="button" onPress={() => router.push("/(player)/(tabs)/tickets")} style={({ pressed }) => [styles.primaryAction, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.control }, pressed && styles.pressed]}>
					<Text style={[styles.primaryActionText, { color: colors.text }]}>{t("home.viewTickets")}</Text>
					<Text style={[styles.actionArrow, { color: colors.accent }]}>→</Text>
				</Pressable>

				{error ? (
					<View style={[styles.errorCard, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}>
						<Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
						<Pressable onPress={() => void dashboardQuery.refetch()} style={styles.retry}><Text style={[styles.retryText, { color: colors.danger }]}>{t("common.retry")}</Text></Pressable>
					</View>
				) : null}

				{dashboardQuery.isLoading ? <ActivityIndicator color={colors.accent} size="large" style={styles.loader} /> : null}
			</ScrollView>
		</SafeAreaView>
	);
}

function LivePill({ colors, state, t }: { colors: AppPalette; state: LiveFeedState; t: (key: string) => string }) {
	const isLive = state === "live";
	const isError = state === "error";
	const label = isLive ? "LIVE FEED" : isError ? t("home.unavailable") : state === "weekend" ? t("home.weekend") : state === "holiday" ? t("home.marketHoliday") : state === "result_pending" ? t("home.resultPending") : state === "pending" ? t("home.marketPending") : state === "loading" ? t("home.feedChecking") : t("home.waiting");
	const color = isError ? colors.danger : isLive ? colors.accent : state === "holiday" ? "#B7791F" : colors.mutedStrong;
	const backgroundColor = isError ? colors.dangerSurface : isLive ? colors.accentMuted : colors.surface;
	return <View style={[styles.livePill, { backgroundColor }]}><View style={[styles.liveDot, { backgroundColor: color }]} /><Text style={[styles.livePillText, { color }]}>{label}</Text></View>;
}

function LiveFeedFallback({ colors, holidayName, onRetry, state, t }: { colors: AppPalette; holidayName?: string; onRetry: () => void; state: LiveFeedState; t: (key: string, values?: Record<string, string | number>) => string }) {
	const copy = state === "loading"
		? { detail: t("home.feedLoadingDetail"), title: t("home.feedChecking") }
		: state === "error"
			? { detail: t("home.feedErrorDetail"), title: t("home.feedError") }
			: state === "weekend"
				? { detail: t("home.weekendDetail"), title: t("home.weekend") }
				: state === "holiday"
					? { detail: t("home.marketHolidayDetail", { name: holidayName ?? "" }), title: t("home.marketHoliday") }
					: state === "result_pending"
						? { detail: t("home.resultPendingDetail"), title: t("home.resultPending") }
						: state === "pending"
							? { detail: t("home.marketPendingDetail"), title: t("home.marketPending") }
							: { detail: t("home.feedWaitingDetail"), title: t("home.feedWaiting") };
	const isNeutralMarketState = state === "weekend" || state === "holiday" || state === "pending" || state === "result_pending";
	return <View style={[styles.liveFallback, { backgroundColor: colors.surface, borderColor: colors.border }]}>{state === "loading" ? <ActivityIndicator color={colors.accent} /> : <View style={[styles.feedStateIcon, { backgroundColor: state === "error" ? colors.dangerSurface : isNeutralMarketState ? colors.card : colors.accentMuted }]}><Text style={[styles.feedStateIconText, { color: state === "error" ? colors.danger : state === "holiday" ? "#B7791F" : colors.accent }]}>{state === "error" ? "!" : state === "weekend" ? "☾" : state === "holiday" ? "✦" : state === "result_pending" ? "⌛" : "…"}</Text></View>}<View style={styles.liveFallbackCopy}><Text style={[styles.liveFallbackTitle, { color: colors.text }]}>{copy.title}</Text><Text style={[styles.liveFallbackDetail, { color: colors.muted }]}>{copy.detail}</Text>{state === "error" ? <Pressable accessibilityRole="button" onPress={onRetry} style={styles.feedRetry}><Text style={[styles.feedRetryText, { color: colors.accent }]}>{t("home.feedRetry")}</Text></Pressable> : null}</View></View>;
}

type MetricIcon = "account_balance" | "confirmation_number" | "pending_actions";

function Metric({ colors, icon, label, value }: { colors: AppPalette; icon: MetricIcon; label: string; value: number | string }) {
	return (
		<View style={[styles.metric, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface }]}>
			<View style={[styles.metricIcon, { backgroundColor: colors.accentMuted }]}>
				<SymbolView name={{ android: icon, ios: "chart.bar.fill", web: icon }} size={16} tintColor={colors.accent} />
			</View>
			<Text numberOfLines={1} style={[styles.metricLabel, { color: colors.textSubtle }]}>{label}</Text>
			<Text numberOfLines={1} style={[styles.metricValue, { color: colors.text }]}>{value}</Text>
		</View>
	);
}

const styles = {
	safeArea: { flex: 1 },
	content: { gap: 14, overflow: "hidden" as const, padding: 20, paddingBottom: 40 },
	headerBackdrop: { borderRadius: 999, height: 230, opacity: 0.32, position: "absolute" as const, right: -110, top: -136, width: 230 },
	topBar: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" as const },
	greetingBlock: { flex: 1, minWidth: 0 },
	eyebrow: { fontSize: 11, fontWeight: "900" as const, letterSpacing: 1.3 },
	greeting: { fontSize: 15, fontWeight: "700" as const, marginTop: 10 },
	playerName: { fontSize: 29, fontWeight: "900" as const, letterSpacing: -0.8, marginTop: 1 },
	avatar: { alignItems: "center" as const, borderRadius: 20, borderWidth: 1, height: 56, justifyContent: "center" as const, marginLeft: 16, width: 56 },
	avatarText: { fontSize: 21, fontWeight: "900" as const },
	subtitle: { fontSize: 14, lineHeight: 21, marginTop: -5 },
	balanceCard: { minHeight: 226, overflow: "hidden" as const, padding: 20, position: "relative" as const },
	balanceHalo: { backgroundColor: "#6AF2A7", borderRadius: 999, height: 210, opacity: 0.14, position: "absolute" as const, right: -104, top: -118, width: 210 },
	balanceHeader: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" as const },
	cardLabel: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 1 },
	approvedPill: { backgroundColor: "rgba(3, 23, 12, 0.18)", borderRadius: appRadius.pill, paddingHorizontal: 10, paddingVertical: 6 },
	approvedText: { fontSize: 10, fontWeight: "900" as const },
	balance: { fontSize: 37, fontWeight: "900" as const, letterSpacing: -1.2, marginTop: 16 },
	cardHint: { fontSize: 13, lineHeight: 19, marginTop: 7 },
	walletLink: { alignItems: "center" as const, alignSelf: "flex-start" as const, backgroundColor: "rgba(3, 23, 12, 0.18)", borderRadius: appRadius.pill, flexDirection: "row" as const, gap: 10, marginTop: 18, minHeight: 42, paddingHorizontal: 15 },
	walletLinkText: { fontSize: 13, fontWeight: "900" as const },
	walletLinkArrow: { fontSize: 18, fontWeight: "800" as const },
	liveCard: { borderWidth: 1, overflow: "hidden" as const, padding: 20, position: "relative" as const },
	liveArc: { borderRadius: 999, borderWidth: 1, height: 245, opacity: 0.62, position: "absolute" as const, right: -80, top: -156, width: 245 },
	row: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" as const },
	liveTitle: { fontSize: 14, fontWeight: "900" as const, letterSpacing: 0.1 },
	livePill: { alignItems: "center" as const, borderRadius: appRadius.pill, flexDirection: "row" as const, gap: 6, paddingHorizontal: 10, paddingVertical: 7 },
	liveDot: { borderRadius: 999, height: 7, width: 7 },
	livePillText: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.8 },
	liveFallback: { alignItems: "center" as const, borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row" as const, gap: 12, marginTop: 20, minHeight: 108, padding: 16 },
	liveFallbackCopy: { flex: 1, gap: 4, minWidth: 0 },
	liveFallbackTitle: { fontSize: 15, fontWeight: "900" as const },
	liveFallbackDetail: { fontSize: 12, lineHeight: 18 },
	feedStateIcon: { alignItems: "center" as const, borderRadius: appRadius.pill, height: 38, justifyContent: "center" as const, width: 38 },
	feedStateIconText: { fontSize: 19, fontWeight: "900" as const },
	feedRetry: { alignSelf: "flex-start" as const, marginTop: 3, paddingVertical: 4 },
	feedRetryText: { fontSize: 12, fontWeight: "900" as const },
	digitRow: { flexDirection: "row" as const, gap: 10, marginTop: 20 },
	digitTile: { alignItems: "center" as const, borderRadius: appRadius.surface, borderWidth: 1, height: 108, justifyContent: "center" as const, minWidth: 92, paddingHorizontal: 16 },
	digit: { fontSize: 68, fontWeight: "900" as const, letterSpacing: -2, lineHeight: 78 },
	liveMeta: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" as const, marginTop: 17 },
	verifiedRow: { alignItems: "center" as const, flexDirection: "row" as const, gap: 7 },
	verifiedMark: { alignItems: "center" as const, borderRadius: 999, height: 18, justifyContent: "center" as const, width: 18 },
	verifiedMarkText: { fontSize: 10, fontWeight: "900" as const },
	verifiedText: { fontSize: 12, fontWeight: "700" as const },
	updatedText: { fontSize: 11, fontWeight: "700" as const },
	resultsLink: { alignItems: "center" as const, borderTopWidth: 1, flexDirection: "row" as const, justifyContent: "space-between" as const, marginTop: 18, minHeight: 48, paddingTop: 13 },
	resultsLinkText: { fontSize: 14, fontWeight: "900" as const },
	resultsLinkArrow: { fontSize: 20, fontWeight: "900" as const },
	metrics: { flexDirection: "row" as const, gap: 10 },
	metric: { borderWidth: 1, flex: 1, minHeight: 122, padding: 13 },
	metricIcon: { alignItems: "center" as const, borderRadius: 10, height: 32, justifyContent: "center" as const, width: 32 },
	metricLabel: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.35, marginTop: 11 },
	metricValue: { fontSize: 15, fontWeight: "900" as const, letterSpacing: -0.35, marginTop: 6 },
	primaryAction: { alignItems: "center" as const, borderWidth: 1, flexDirection: "row" as const, justifyContent: "space-between" as const, minHeight: 55, paddingHorizontal: 18 },
	primaryActionText: { fontSize: 15, fontWeight: "800" as const },
	actionArrow: { fontSize: 23, fontWeight: "700" as const },
	pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] },
	errorCard: { borderRadius: appRadius.surface, borderWidth: 1, padding: 14 },
	errorText: { fontSize: 13, lineHeight: 19 },
	retry: { alignSelf: "flex-start" as const, marginTop: 10, paddingVertical: 4 },
	retryText: { fontSize: 13, fontWeight: "800" as const },
	loader: { marginVertical: 12 },
} as const;
