import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, playerApiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { appRadius, useAppTheme } from "@/theme/tokens";

type Dashboard = {
	player?: { name?: string; walletBalance?: number | null };
	summary?: { pendingStake?: number; potentialPayout?: number; todayTicketCount?: number };
	thaiStockLive?: { live?: { time?: string; twod?: string } };
};

const formatAmount = (value: number | null | undefined) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

export default function HomeScreen() {
	const { data: session } = authClient.useSession();
	const colors = useAppTheme();
	const [dashboard, setDashboard] = useState<Dashboard | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const playerName = dashboard?.player?.name ?? session?.user.name ?? "Player";
	const initial = useMemo(() => playerName.trim().charAt(0).toUpperCase() || "P", [playerName]);
	const liveValue = dashboard?.thaiStockLive?.live?.twod || "--";

	const loadDashboard = useCallback(async (refresh = false) => {
		if (refresh) {
			setIsRefreshing(true);
		} else {
			setIsLoading(true);
		}
		setError(null);

		try {
			setDashboard(await playerApiFetch<Dashboard>("/player/dashboard"));
		} catch (caught) {
			if (caught instanceof ApiError && caught.status === 401) {
				await authClient.signOut();
			}
			setError(caught instanceof Error ? caught.message : "Unable to load your dashboard.");
		} finally {
			setIsLoading(false);
			setIsRefreshing(false);
		}
	}, []);

	useEffect(() => {
		const timer = setTimeout(() => {
			void loadDashboard();
		}, 0);

		return () => clearTimeout(timer);
	}, [loadDashboard]);

	return (
		<SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={["top"]}>
			<ScrollView
				contentContainerStyle={styles.content}
				refreshControl={<RefreshControl onRefresh={() => void loadDashboard(true)} refreshing={isRefreshing} tintColor={colors.accent} />}
			>
				<View style={styles.topBar}>
					<View>
						<Text style={[styles.eyebrow, { color: colors.accent }]}>OB 2D / 3D</Text>
						<Text style={[styles.title, { color: colors.text }]}>Good to see you, {playerName}</Text>
					</View>
					<View style={[styles.avatar, { backgroundColor: colors.accentMuted, borderColor: colors.borderStrong }]}>
						<Text style={[styles.avatarText, { color: colors.accent }]}>{initial}</Text>
					</View>
				</View>
				<Text style={[styles.subtitle, { color: colors.muted }]}>Your approved wallet balance and live market snapshot.</Text>

				<View style={[styles.balanceCard, { backgroundColor: colors.accent, borderRadius: appRadius.card }]}>
					<View style={styles.balanceHeader}>
						<Text style={[styles.cardLabel, { color: colors.textOnAccent }]}>AVAILABLE BALANCE</Text>
						<View style={[styles.approvedPill, { backgroundColor: "rgba(3, 23, 12, 0.16)" }]}><Text style={[styles.approvedText, { color: colors.textOnAccent }]}>APPROVED</Text></View>
					</View>
					<Text style={[styles.balance, { color: colors.textOnAccent }]}>{isLoading ? "—" : formatAmount(dashboard?.player?.walletBalance)}</Text>
					<Text style={[styles.cardHint, { color: colors.textOnAccent }]}>Deposits and winnings appear after approval.</Text>
					<Pressable onPress={() => router.push("/wallet" as Href)} style={({ pressed }) => [styles.walletLink, { backgroundColor: "rgba(3, 23, 12, 0.16)" }, pressed && styles.pressed]}>
						<Text style={[styles.walletLinkText, { color: colors.textOnAccent }]}>Deposit or withdraw</Text><Text style={[styles.walletLinkArrow, { color: colors.textOnAccent }]}>→</Text>
					</Pressable>
				</View>

				<View style={[styles.liveCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<View style={[styles.liveGlow, { backgroundColor: colors.accentMuted }]} />
					<View style={styles.row}>
						<Text style={[styles.cardLabel, { color: colors.mutedStrong }]}>LATEST SET 2D</Text>
						<View style={[styles.livePill, { backgroundColor: colors.accentMuted }]}><View style={[styles.liveDot, { backgroundColor: colors.accent }]} /><Text style={[styles.livePillText, { color: colors.accent }]}>LIVE FEED</Text></View>
					</View>
					<Text style={[styles.liveNumber, { color: colors.live }]}>{liveValue}</Text>
					<Text style={[styles.cardHint, { color: colors.muted }]}>The value above is supplied by the server-verified SET feed.</Text>
					<Pressable onPress={() => router.push("/(player)/results" as Href)} style={({ pressed }) => [styles.resultsLink, { borderColor: colors.border }, pressed && styles.pressed]}>
						<Text style={[styles.resultsLinkText, { color: colors.text }]}>View official results</Text><Text style={[styles.resultsLinkArrow, { color: colors.accent }]}>→</Text>
					</Pressable>
				</View>

				<View style={styles.metrics}>
					<Metric colors={colors} label="TODAY'S TICKETS" value={dashboard?.summary?.todayTicketCount ?? 0} />
					<Metric colors={colors} label="PENDING STAKE" value={formatAmount(dashboard?.summary?.pendingStake)} />
					<Metric colors={colors} label="POTENTIAL PAYOUT" value={formatAmount(dashboard?.summary?.potentialPayout)} />
				</View>

				<Pressable onPress={() => router.push("/(player)/tickets")} style={({ pressed }) => [styles.primaryAction, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.control }, pressed && styles.pressed]}>
					<Text style={[styles.primaryActionText, { color: colors.text }]}>View my tickets</Text>
					<Text style={[styles.actionArrow, { color: colors.accent }]}>→</Text>
				</Pressable>

				{error ? (
					<View style={[styles.errorCard, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}> 
						<Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
						<Pressable onPress={() => void loadDashboard()} style={styles.retry}><Text style={[styles.retryText, { color: colors.danger }]}>Try again</Text></Pressable>
					</View>
				) : null}

				{isLoading ? <ActivityIndicator color={colors.accent} size="large" style={styles.loader} /> : null}
			</ScrollView>
		</SafeAreaView>
	);
}

function Metric({ colors, label, value }: { colors: ReturnType<typeof useAppTheme>; label: string; value: number | string }) {
	return <View style={[styles.metric, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface }]}><Text style={[styles.metricLabel, { color: colors.textSubtle }]}>{label}</Text><Text style={[styles.metricValue, { color: colors.text }]}>{value}</Text></View>;
}

const styles = {
	safeArea: { flex: 1 },
	content: { gap: 14, padding: 20, paddingBottom: 40 },
	topBar: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
	eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.3 },
	title: { fontSize: 27, fontWeight: "900", letterSpacing: -0.7, marginTop: 6, maxWidth: 280 },
	avatar: { alignItems: "center", borderRadius: 18, borderWidth: 1, height: 48, justifyContent: "center", width: 48 },
	avatarText: { fontSize: 19, fontWeight: "900" },
	subtitle: { fontSize: 14, lineHeight: 21, marginBottom: 4 },
	balanceCard: { marginTop: 2, padding: 20 },
	balanceHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
	cardLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 1 },
	approvedPill: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
	approvedText: { fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
	balance: { fontSize: 38, fontWeight: "900", letterSpacing: -1.2, marginTop: 12 },
	cardHint: { fontSize: 13, lineHeight: 19, marginTop: 7 },
	walletLink: { alignItems: "center", alignSelf: "flex-start", borderRadius: appRadius.pill, flexDirection: "row", gap: 10, marginTop: 17, minHeight: 40, paddingHorizontal: 13 },
	walletLinkText: { fontSize: 13, fontWeight: "900" },
	walletLinkArrow: { fontSize: 18, fontWeight: "800" },
	liveCard: { borderWidth: 1, overflow: "hidden", padding: 20, position: "relative" },
	liveGlow: { borderRadius: 999, height: 170, opacity: 0.22, position: "absolute", right: -74, top: -76, width: 170 },
	row: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
	livePill: { alignItems: "center", borderRadius: 999, flexDirection: "row", gap: 6, paddingHorizontal: 10, paddingVertical: 6 },
	liveDot: { borderRadius: 999, height: 6, width: 6 },
	livePillText: { fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
	liveNumber: { fontSize: 72, fontWeight: "900", letterSpacing: 4, lineHeight: 84, marginTop: 8 },
	resultsLink: { alignItems: "center", borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", marginTop: 17, paddingTop: 13 },
	resultsLinkText: { fontSize: 13, fontWeight: "900" },
	resultsLinkArrow: { fontSize: 19, fontWeight: "900" },
	metrics: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
	metric: { borderWidth: 1, flexBasis: "47%", flexGrow: 1, minHeight: 96, padding: 14 },
	metricLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.75, lineHeight: 15 },
	metricValue: { fontSize: 20, fontWeight: "900", letterSpacing: -0.4, marginTop: 8 },
	primaryAction: { alignItems: "center", borderWidth: 1, flexDirection: "row", justifyContent: "space-between", minHeight: 56, paddingHorizontal: 18 },
	primaryActionText: { fontSize: 15, fontWeight: "800" },
	actionArrow: { fontSize: 23, fontWeight: "700" },
	pressed: { opacity: 0.72, transform: [{ scale: 0.99 }] },
	errorCard: { borderRadius: appRadius.surface, borderWidth: 1, padding: 14 },
	errorText: { fontSize: 13, lineHeight: 19 },
	retry: { alignSelf: "flex-start", marginTop: 10, paddingVertical: 4 },
	retryText: { fontSize: 13, fontWeight: "800" },
	loader: { marginVertical: 12 },
} as const;
