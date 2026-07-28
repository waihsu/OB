import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/screen-state";
import { useResultsQuery, useResultsRealtime } from "@/features/results/hooks/use-results";
import type { ResultDraw, ResultFilter } from "@/features/results/types/results.types";
import { useLanguage } from "@/i18n/language";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

const formatWhen = (value: string) => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "Result time unavailable";
	return date.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short" });
};

const emptyDraws: ResultDraw[] = [];
// This feature exposes Operations-confirmed draws only and refreshes on draw events.

export default function ResultsScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const resultsQuery = useResultsQuery();
	useResultsRealtime();
	const draws = useMemo(() => resultsQuery.data?.pages.flatMap((page) => page.items) ?? emptyDraws, [resultsQuery.data]);
	const [filter, setFilter] = useState<ResultFilter>("all");
	const error = resultsQuery.error instanceof Error ? resultsQuery.error.message : null;

	const results = useMemo(
		() => draws
			.filter((draw) => Boolean(draw.result) && ["resulted", "settled"].includes(draw.status))
			.filter((draw) => filter === "all" || draw.gameType === filter)
			.sort((left, right) => Date.parse(right.settledAt ?? right.updatedAt) - Date.parse(left.settledAt ?? left.updatedAt)),
		[draws, filter],
	);
	const latest = results[0];

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
		<ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl onRefresh={() => void resultsQuery.refetch()} refreshing={resultsQuery.isRefetching} tintColor={colors.accent} />}>
			<View style={styles.topRow}><View><Text style={[styles.eyebrow, { color: colors.accent }]}>OFFICIAL RESULTS</Text><Text style={[styles.title, { color: colors.text }]}>{t("results.title")}</Text><Text style={[styles.subtitle, { color: colors.muted }]}>{t("results.confirmed")}</Text></View><Pressable onPress={() => router.back()} style={[styles.closeButton, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.closeText, { color: colors.text }]}>{t("common.back")}</Text></Pressable></View>

			<View style={styles.filters}><FilterButton active={filter === "all"} colors={colors} label={t("results.all")} onPress={() => setFilter("all")} /><FilterButton active={filter === "two_d"} colors={colors} label="2D" onPress={() => setFilter("two_d")} /><FilterButton active={filter === "three_d"} colors={colors} label="3D" onPress={() => setFilter("three_d")} /></View>

			{resultsQuery.isLoading ? <LoadingState colors={colors} label={t("results.loading")} /> : null}
			{error ? <ErrorState colors={colors} message={error} onRetry={() => void resultsQuery.refetch()} /> : null}
			{!resultsQuery.isLoading && !error && latest ? <View style={[styles.latestCard, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.latestLabel, { color: colors.accent }]}>{t("results.latest", { gameType: latest.gameType === "two_d" ? "2D" : "3D" })}</Text><View style={styles.latestRow}><Text style={[styles.latestNumber, { color: colors.live }]}>{latest.result}</Text><View style={styles.latestMeta}><Text style={[styles.statusPill, { backgroundColor: colors.accentMuted, color: colors.accent }]}>{latest.status === "settled" ? "SETTLED" : "RESULTED"}</Text><Text style={[styles.time, { color: colors.muted }]}>{formatWhen(latest.settledAt ?? latest.updatedAt)}</Text></View></View><Text style={[styles.latestName, { color: colors.text }]}>{latest.name}</Text></View> : null}
			{!resultsQuery.isLoading && !error && results.length === 0 ? <EmptyState colors={colors} description={t("results.emptyDescription")} title={t("results.emptyTitle")} /> : null}

			{results.length > 0 ? <Text style={[styles.historyTitle, { color: colors.text }]}>{t("results.history")}</Text> : null}
			{results.slice(latest ? 1 : 0).map((draw) => <ResultRow colors={colors} draw={draw} key={draw.id} />)}
			{resultsQuery.hasNextPage ? <Pressable disabled={resultsQuery.isFetchingNextPage} onPress={() => void resultsQuery.fetchNextPage()} style={[styles.loadMoreButton, { backgroundColor: colors.card, borderColor: colors.border }, resultsQuery.isFetchingNextPage && { opacity: 0.55 }]}>{resultsQuery.isFetchingNextPage ? <ActivityIndicator color={colors.accent} /> : <Text style={[styles.loadMoreText, { color: colors.accent }]}>{t("results.loadOlder")}</Text>}</Pressable> : null}
		</ScrollView>
	</SafeAreaView>;
}

function FilterButton({ active, colors, label, onPress }: { active: boolean; colors: AppPalette; label: string; onPress: () => void }) {
	return <Pressable onPress={onPress} style={[styles.filter, { backgroundColor: active ? colors.accentMuted : colors.card, borderColor: active ? colors.accent : colors.border }]}><Text style={[styles.filterText, { color: active ? colors.accent : colors.text }]}>{label}</Text></Pressable>;
}

function ResultRow({ colors, draw }: { colors: AppPalette; draw: ResultDraw }) {
	return <View style={[styles.resultRow, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.resultType}><Text style={[styles.typeLabel, { color: colors.textSubtle }]}>{draw.gameType === "two_d" ? "2D" : "3D"}</Text><Text numberOfLines={1} style={[styles.drawName, { color: colors.text }]}>{draw.name}</Text><Text style={[styles.time, { color: colors.muted }]}>{formatWhen(draw.settledAt ?? draw.updatedAt)}</Text></View><Text style={[styles.rowNumber, { color: colors.live }]}>{draw.result}</Text></View>;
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
	loadMoreButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 50 },
	loadMoreText: { fontSize: 13, fontWeight: "900" },
} as const;
