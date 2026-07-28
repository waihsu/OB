import { Redirect, router } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LanguageToggle } from "@/components/language-toggle";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/i18n/language";
import { appRadius, useAppTheme } from "@/theme/tokens";
import { useGuestMarketQuery } from "../hooks/use-guest-market";

const hasTwoDigits = (value?: string | null) => /^\d{2}$/.test(value ?? "");

const formatCloseTime = (value: string) => new Intl.DateTimeFormat("en-US", {
	hour: "numeric",
	minute: "2-digit",
	timeZone: "Asia/Yangon",
}).format(new Date(value));

export default function GuestHomeScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const { data: session, isPending: isSessionPending } = authClient.useSession();
	const isAuthenticated = Boolean(session?.session);
	const marketQuery = useGuestMarketQuery(!isSessionPending && !isAuthenticated);
	const market = marketQuery.data;
	const liveDigits = hasTwoDigits(market?.live?.twod) ? market!.live!.twod.split("") : null;
	const isLive = Boolean(liveDigits);
	const error = marketQuery.error instanceof Error ? marketQuery.error.message : null;

	// Guest Home is deliberately public, but it must never remain visible once
	// this device has an authenticated Better Auth session.
	if (isSessionPending) {
		return <SafeAreaView style={[styles.safeArea, styles.sessionLoading, { backgroundColor: colors.background }]} edges={["top", "bottom"]}><ActivityIndicator color={colors.accent} /></SafeAreaView>;
	}

	if (isAuthenticated) return <Redirect href="/(player)/(tabs)/home" />;

	return (
		<SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
			<ScrollView
				contentContainerStyle={styles.content}
				refreshControl={<RefreshControl refreshing={marketQuery.isRefetching} onRefresh={() => void marketQuery.refetch()} tintColor={colors.accent} />}
			>
				<View style={[styles.headerHalo, { backgroundColor: colors.accentMuted }]} />
				<View style={styles.topRow}>
					<View>
						<Text style={[styles.brand, { color: colors.accent }]}>OB 2D / 3D</Text>
						<Text style={[styles.guestLabel, { color: colors.mutedStrong }]}>{t("guest.browseAsGuest")}</Text>
					</View>
					<LanguageToggle />
				</View>
				<Text style={[styles.title, { color: colors.text }]}>{t("guest.title")}</Text>
				<Text style={[styles.subtitle, { color: colors.muted }]}>{t("guest.subtitle")}</Text>

				<View style={[styles.liveCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<View style={styles.liveHeader}>
						<Text style={[styles.cardLabel, { color: colors.mutedStrong }]}>{t("home.latestSet")}</Text>
						<View style={[styles.livePill, { backgroundColor: isLive ? colors.accentMuted : colors.surface }]}><View style={[styles.dot, { backgroundColor: isLive ? colors.accent : colors.muted }]} /><Text style={[styles.livePillText, { color: isLive ? colors.accent : colors.mutedStrong }]}>{isLive ? "LIVE" : t("home.waiting")}</Text></View>
					</View>
					{marketQuery.isLoading ? <View style={styles.liveLoading}><ActivityIndicator color={colors.accent} /><Text style={[styles.liveUnavailable, { color: colors.muted }]}>{t("common.loading")}</Text></View> : liveDigits ? (
						<View style={styles.digits}>{liveDigits.map((digit, index) => <View key={`${digit}-${index}`} style={[styles.digitTile, { backgroundColor: colors.accentMuted, borderColor: colors.border }]}><Text style={[styles.digit, { color: colors.live }]}>{digit}</Text></View>)}</View>
					) : <View style={[styles.liveUnavailableBox, { backgroundColor: colors.surface }]}><Text style={[styles.liveUnavailable, { color: colors.muted }]}>{t("guest.liveUnavailable")}</Text></View>}
					<Text style={[styles.verified, { color: colors.muted }]}>{market?.live?.time ? `✓ ${t("home.verified")} · ${market.live.time}` : `✓ ${t("home.verified")}`}</Text>
				</View>

				{market?.marketNotice ? <View style={[styles.notice, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.noticeTitle, { color: colors.text }]}>{t("guest.marketNotice")}</Text><Text style={[styles.noticeText, { color: colors.muted }]}>{market.marketNotice.message}</Text></View> : null}

				<View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface }]}>
					<Text style={[styles.sectionTitle, { color: colors.text }]}>{t("guest.marketSchedule")}</Text>
					{market?.openMarkets.length ? market.openMarkets.map((draw) => <View key={draw.name} style={[styles.marketRow, { borderColor: colors.border }]}><View><Text style={[styles.marketName, { color: colors.text }]}>{draw.name}</Text><Text style={[styles.marketTime, { color: colors.muted }]}>{draw.status === "open" ? `${t("guest.open")} · ${formatCloseTime(draw.closeAt)}` : t("guest.marketClosed")}</Text></View><Text style={[styles.gameBadge, { color: colors.accent, backgroundColor: colors.accentMuted }]}>{draw.gameType === "two_d" ? "2D" : "3D"}</Text></View>) : <Text style={[styles.empty, { color: colors.muted }]}>{t("guest.marketClosed")}</Text>}
				</View>

				<View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface }]}>
					<Text style={[styles.sectionTitle, { color: colors.text }]}>{t("guest.recentResults")}</Text>
					{market?.recentResults.length ? market.recentResults.map((result) => <View key={`${result.name}-${result.closeAt}`} style={[styles.resultRow, { borderColor: colors.border }]}><Text style={[styles.resultName, { color: colors.mutedStrong }]}>{result.name}</Text><Text style={[styles.resultValue, { color: colors.accent }]}>{hasTwoDigits(result.result) ? result.result : "—"}</Text></View>) : <Text style={[styles.empty, { color: colors.muted }]}>{t("guest.noResults")}</Text>}
				</View>

				{error ? <View style={[styles.errorBox, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}><Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text><Pressable onPress={() => void marketQuery.refetch()}><Text style={[styles.retry, { color: colors.danger }]}>{t("guest.tryAgain")}</Text></Pressable></View> : null}
				<Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={({ pressed }) => [styles.primaryButton, { backgroundColor: colors.accent, borderRadius: appRadius.control }, pressed && styles.pressed]}><Text style={[styles.primaryText, { color: colors.textOnAccent }]}>{t("guest.signIn")}  →</Text></Pressable>
				<Pressable accessibilityRole="button" onPress={() => router.push("/sign-up")} style={({ pressed }) => [styles.secondaryButton, { borderColor: colors.borderStrong, borderRadius: appRadius.control }, pressed && styles.pressed]}><Text style={[styles.secondaryText, { color: colors.text }]}>{t("guest.createAccount")}</Text></Pressable>
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = {
	safeArea: { flex: 1 },
	sessionLoading: { alignItems: "center" as const, justifyContent: "center" as const },
	content: { gap: 14, overflow: "hidden" as const, padding: 20, paddingBottom: 32 },
	headerHalo: { borderRadius: 999, height: 220, opacity: 0.55, position: "absolute" as const, right: -110, top: -155, width: 220 },
	topRow: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" },
	brand: { fontSize: 11, fontWeight: "900" as const, letterSpacing: 1.3 },
	guestLabel: { fontSize: 13, fontWeight: "700" as const, marginTop: 7 },
	title: { fontSize: 31, fontWeight: "900" as const, letterSpacing: -0.8, marginTop: 8 },
	subtitle: { fontSize: 14, lineHeight: 21, marginTop: -5 },
	liveCard: { borderWidth: 1, padding: 20 },
	liveHeader: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" },
	cardLabel: { fontSize: 14, fontWeight: "900" as const },
	livePill: { alignItems: "center" as const, borderRadius: appRadius.pill, flexDirection: "row" as const, gap: 6, paddingHorizontal: 10, paddingVertical: 7 },
	dot: { borderRadius: 9, height: 7, width: 7 },
	livePillText: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.8 },
	digits: { flexDirection: "row" as const, gap: 10, marginTop: 18 },
	digitTile: { alignItems: "center" as const, borderRadius: appRadius.surface, borderWidth: 1, height: 108, justifyContent: "center" as const, width: 102 },
	digit: { fontSize: 68, fontWeight: "900" as const, letterSpacing: -2, lineHeight: 78 },
	liveLoading: { alignItems: "center" as const, gap: 12, justifyContent: "center" as const, minHeight: 108 },
	liveUnavailableBox: { alignItems: "center" as const, borderRadius: appRadius.surface, justifyContent: "center" as const, marginTop: 18, minHeight: 108, padding: 16 },
	liveUnavailable: { fontSize: 13, fontWeight: "700" as const, textAlign: "center" as const },
	verified: { fontSize: 12, fontWeight: "700" as const, marginTop: 16 },
	notice: { borderRadius: appRadius.surface, borderWidth: 1, gap: 4, padding: 15 },
	noticeTitle: { fontSize: 13, fontWeight: "900" as const },
	noticeText: { fontSize: 13, lineHeight: 19 },
	sectionCard: { borderWidth: 1, padding: 18 },
	sectionTitle: { fontSize: 16, fontWeight: "900" as const, marginBottom: 8 },
	marketRow: { alignItems: "center" as const, borderTopWidth: 1, flexDirection: "row" as const, justifyContent: "space-between", minHeight: 62, paddingVertical: 10 },
	marketName: { fontSize: 14, fontWeight: "800" as const },
	marketTime: { fontSize: 12, fontWeight: "700" as const, marginTop: 4 },
	gameBadge: { borderRadius: appRadius.pill, fontSize: 11, fontWeight: "900" as const, overflow: "hidden" as const, paddingHorizontal: 10, paddingVertical: 6 },
	resultRow: { alignItems: "center" as const, borderTopWidth: 1, flexDirection: "row" as const, justifyContent: "space-between", minHeight: 50 },
	resultName: { flex: 1, fontSize: 13, fontWeight: "800" as const, paddingRight: 12 },
	resultValue: { fontSize: 24, fontWeight: "900" as const },
	empty: { fontSize: 13, lineHeight: 20, paddingVertical: 12 },
	errorBox: { borderRadius: appRadius.surface, borderWidth: 1, gap: 8, padding: 14 },
	errorText: { fontSize: 13, lineHeight: 19 },
	retry: { fontSize: 13, fontWeight: "900" as const, paddingVertical: 4 },
	primaryButton: { alignItems: "center" as const, justifyContent: "center" as const, minHeight: 54 },
	primaryText: { fontSize: 16, fontWeight: "900" as const },
	secondaryButton: { alignItems: "center" as const, borderWidth: 1, justifyContent: "center" as const, minHeight: 52 },
	secondaryText: { fontSize: 15, fontWeight: "900" as const },
	pressed: { opacity: 0.75, transform: [{ scale: 0.985 }] },
} as const;
