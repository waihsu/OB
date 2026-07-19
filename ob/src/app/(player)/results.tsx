import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, playerApiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

type GameType = "three_d" | "two_d";
type Draw = {
	closeAt: string;
	gameType: GameType;
	id: string;
	name: string;
	result: string | null;
	settledAt: string | null;
	status: "cancelled" | "closed" | "draft" | "open" | "resulted" | "settled";
	updatedAt: string;
};
type ResultFilter = "all" | GameType;

const formatWhen = (value: string) => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "Result time unavailable";
	return date.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short" });
};

export default function ResultsScreen() {
	const colors = useAppTheme();
	const [draws, setDraws] = useState<Draw[]>([]);
	const [filter, setFilter] = useState<ResultFilter>("all");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);

	const results = useMemo(
		() => draws
			.filter((draw) => Boolean(draw.result) && ["resulted", "settled"].includes(draw.status))
			.filter((draw) => filter === "all" || draw.gameType === filter)
			.sort((left, right) => Date.parse(right.settledAt ?? right.updatedAt) - Date.parse(left.settledAt ?? left.updatedAt)),
		[draws, filter],
	);
	const latest = results[0];

	const load = useCallback(async (refresh = false) => {
		if (refresh) setIsRefreshing(true); else setIsLoading(true);
		setError(null);
		try {
			setDraws(await playerApiFetch<Draw[]>("/player/draws?limit=100"));
		} catch (caught) {
			if (caught instanceof ApiError && caught.status === 401) await authClient.signOut();
			setError(caught instanceof Error ? caught.message : "Unable to load official results.");
		} finally {
			setIsLoading(false);
			setIsRefreshing(false);
		}
	}, []);

	useEffect(() => {
		const timer = setTimeout(() => void load(), 0);
		return () => clearTimeout(timer);
	}, [load]);

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
		<ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl onRefresh={() => void load(true)} refreshing={isRefreshing} tintColor={colors.accent} />}>
			<View style={styles.topRow}><View><Text style={[styles.eyebrow, { color: colors.accent }]}>OFFICIAL RESULTS</Text><Text style={[styles.title, { color: colors.text }]}>2D and 3D results</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Only results confirmed by Operations appear here.</Text></View><Pressable onPress={() => router.back()} style={[styles.closeButton, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.closeText, { color: colors.text }]}>Back</Text></Pressable></View>

			<View style={styles.filters}><FilterButton active={filter === "all"} colors={colors} label="All" onPress={() => setFilter("all")} /><FilterButton active={filter === "two_d"} colors={colors} label="2D" onPress={() => setFilter("two_d")} /><FilterButton active={filter === "three_d"} colors={colors} label="3D" onPress={() => setFilter("three_d")} /></View>

			{isLoading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 34 }} /> : null}
			{error ? <ErrorCard colors={colors} message={error} onRetry={() => void load()} /> : null}
			{!isLoading && !error && latest ? <View style={[styles.latestCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.latestLabel, { color: colors.accent }]}>LATEST CONFIRMED {latest.gameType === "two_d" ? "2D" : "3D"}</Text><View style={styles.latestRow}><Text style={[styles.latestNumber, { color: colors.live }]}>{latest.result}</Text><View style={styles.latestMeta}><Text style={[styles.statusPill, { backgroundColor: colors.accentMuted, color: colors.accent }]}>{latest.status === "settled" ? "SETTLED" : "RESULTED"}</Text><Text style={[styles.time, { color: colors.muted }]}>{formatWhen(latest.settledAt ?? latest.updatedAt)}</Text></View></View><Text style={[styles.latestName, { color: colors.text }]}>{latest.name}</Text></View> : null}
			{!isLoading && !error && results.length === 0 ? <EmptyResults colors={colors} /> : null}

			{results.length > 0 ? <Text style={[styles.historyTitle, { color: colors.text }]}>Result history</Text> : null}
			{results.slice(latest ? 1 : 0).map((draw) => <ResultRow colors={colors} draw={draw} key={draw.id} />)}
		</ScrollView>
	</SafeAreaView>;
}

function FilterButton({ active, colors, label, onPress }: { active: boolean; colors: AppPalette; label: string; onPress: () => void }) {
	return <Pressable onPress={onPress} style={[styles.filter, { backgroundColor: active ? colors.accentMuted : colors.card, borderColor: active ? colors.accent : colors.border }]}><Text style={[styles.filterText, { color: active ? colors.accent : colors.text }]}>{label}</Text></Pressable>;
}

function ResultRow({ colors, draw }: { colors: AppPalette; draw: Draw }) {
	return <View style={[styles.resultRow, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.resultType}><Text style={[styles.typeLabel, { color: colors.textSubtle }]}>{draw.gameType === "two_d" ? "2D" : "3D"}</Text><Text numberOfLines={1} style={[styles.drawName, { color: colors.text }]}>{draw.name}</Text><Text style={[styles.time, { color: colors.muted }]}>{formatWhen(draw.settledAt ?? draw.updatedAt)}</Text></View><Text style={[styles.rowNumber, { color: colors.live }]}>{draw.result}</Text></View>;
}

function EmptyResults({ colors }: { colors: AppPalette }) {
	return <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.emptyTitle, { color: colors.text }]}>No confirmed results yet</Text><Text style={[styles.emptyText, { color: colors.muted }]}>Results will appear after Operations confirms the draw.</Text></View>;
}

function ErrorCard({ colors, message, onRetry }: { colors: AppPalette; message: string; onRetry: () => void }) {
	return <View style={[styles.error, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}><Text style={[styles.errorText, { color: colors.danger }]}>{message}</Text><Pressable onPress={onRetry} style={styles.retry}><Text style={[styles.retryText, { color: colors.danger }]}>Try again</Text></Pressable></View>;
}

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	topRow: { alignItems: "flex-start", flexDirection: "row", gap: 12, justifyContent: "space-between" },
	eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2 },
	title: { fontSize: 28, fontWeight: "900", letterSpacing: -0.7, marginTop: 5 },
	subtitle: { fontSize: 13, lineHeight: 19, marginTop: 5 },
	closeButton: { borderRadius: appRadius.control, borderWidth: 1, minHeight: 40, paddingHorizontal: 13, paddingVertical: 10 },
	closeText: { fontSize: 12, fontWeight: "900" },
	filters: { flexDirection: "row", gap: 8, marginTop: 3 },
	filter: { alignItems: "center", borderRadius: appRadius.pill, borderWidth: 1, flex: 1, minHeight: 43, justifyContent: "center" },
	filterText: { fontSize: 13, fontWeight: "900" },
	latestCard: { borderRadius: appRadius.card, borderWidth: 1, padding: 18 },
	latestLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.9 },
	latestRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
	latestNumber: { fontSize: 58, fontWeight: "900", letterSpacing: 4 },
	latestMeta: { alignItems: "flex-end", gap: 9 },
	statusPill: { borderRadius: appRadius.pill, fontSize: 10, fontWeight: "900", letterSpacing: 0.7, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 6 },
	time: { fontSize: 11, lineHeight: 16 },
	latestName: { fontSize: 14, fontWeight: "900", marginTop: 8 },
	historyTitle: { fontSize: 17, fontWeight: "900", marginTop: 4 },
	resultRow: { alignItems: "center", borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", padding: 15 },
	resultType: { flex: 1, minWidth: 0 },
	typeLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
	drawName: { fontSize: 14, fontWeight: "900", marginTop: 4 },
	rowNumber: { fontSize: 31, fontWeight: "900", letterSpacing: 2, marginLeft: 14 },
	empty: { alignItems: "center", borderRadius: appRadius.card, borderStyle: "dashed", borderWidth: 1, gap: 7, padding: 30 },
	emptyTitle: { fontSize: 16, fontWeight: "900" },
	emptyText: { fontSize: 13, lineHeight: 19, textAlign: "center" },
	error: { borderRadius: appRadius.surface, borderWidth: 1, padding: 14 },
	errorText: { fontSize: 13, lineHeight: 19 },
	retry: { alignSelf: "flex-start", marginTop: 8 },
	retryText: { fontSize: 13, fontWeight: "900" },
} as const;
