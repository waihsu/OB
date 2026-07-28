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
import { useCancelTicketMutation, useTicketsQuery, useTicketsRealtime } from "@/features/tickets/hooks/use-tickets";
import type { Bet, BetStatus, TicketFilter } from "@/features/tickets/types/tickets.types";
import { useLanguage } from "@/i18n/language";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

const formatAmount = (value: number) => new Intl.NumberFormat("en-US").format(value);
// This feature owns ticket history, cancellation, and server-authoritative settlement state.
const emptyBets: Bet[] = [];

const statusLabel = (t: (key: string) => string, status: BetStatus) => t(`tickets.status.${status}`);

const statusColors = (colors: AppPalette, status: BetStatus) => {
	if (status === "won") return { backgroundColor: colors.accentMuted, color: colors.accent };
	if (status === "lost" || status === "cancelled") return { backgroundColor: colors.dangerSurface, color: colors.danger };
	return { backgroundColor: colors.surface, color: colors.mutedStrong };
};

export default function TicketsScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const ticketsQuery = useTicketsQuery();
	const cancelTicketMutation = useCancelTicketMutation();
	useTicketsRealtime();
	const bets = useMemo(() => ticketsQuery.data?.pages.flatMap((page) => page.items) ?? emptyBets, [ticketsQuery.data]);
	const [filter, setFilter] = useState<TicketFilter>("all");
	const [localError, setLocalError] = useState<string | null>(null);
	const error = localError ?? (ticketsQuery.error instanceof Error ? ticketsQuery.error.message : null);
	const cancelingBetId = cancelTicketMutation.isPending ? cancelTicketMutation.variables ?? null : null;

	const pendingCount = useMemo(() => bets.filter((bet) => bet.status === "pending").length, [bets]);
	const visibleBets = useMemo(() => bets.filter((bet) => filter === "all" || bet.status === filter), [bets, filter]);

	const cancelBet = (bet: Bet) => {
		Alert.alert("Cancel this ticket?", `${bet.number} will be cancelled and ${formatAmount(bet.amount)} will be returned only if the market is still open.`, [
			{ style: "cancel", text: "Keep ticket" },
			{
				style: "destructive",
				text: "Cancel ticket",
				onPress: () => {
					void (async () => {
						setLocalError(null);
						try {
							await cancelTicketMutation.mutateAsync(bet.id);
						} catch (caught) {
							setLocalError(caught instanceof Error ? caught.message : "Unable to cancel this ticket.");
						}
					})();
				},
			},
		]);
	};

	return (
		<SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
			<ScrollView
				contentContainerStyle={{ gap: 14, padding: 20, paddingBottom: 40 }}
				refreshControl={<RefreshControl onRefresh={() => void ticketsQuery.refetch()} refreshing={ticketsQuery.isRefetching} tintColor={colors.accent} />}
			>
				<Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>{t("tickets.history")}</Text>
				<Text style={{ color: colors.text, fontSize: 28, fontWeight: "900", letterSpacing: -0.7 }}>{t("tickets.myTickets")}</Text>
				<Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>{t("tickets.subtitle")}</Text>

				<View style={{ alignItems: "center", backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", marginTop: 4, padding: 16 }}>
					<View><Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: "900", letterSpacing: 0.9 }}>{t("tickets.pendingInList")}</Text><Text style={{ color: colors.text, fontSize: 25, fontWeight: "900", marginTop: 4 }}>{pendingCount}</Text></View>
					<View style={{ backgroundColor: colors.accentMuted, borderRadius: appRadius.pill, paddingHorizontal: 11, paddingVertical: 7 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900" }}>{t("tickets.liveStatus")}</Text></View>
				</View>
				<View style={styles.filters}>{(["all", "pending", "won", "lost", "cancelled"] as const).map((value) => <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filter, { backgroundColor: filter === value ? colors.accentMuted : colors.card, borderColor: filter === value ? colors.accent : colors.border }]}><Text style={[styles.filterText, { color: filter === value ? colors.accent : colors.text }]}>{value === "all" ? t("tickets.all") : statusLabel(t, value)}</Text></Pressable>)}</View>

				{ticketsQuery.isLoading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 30 }} /> : null}
				{error ? <ErrorCard colors={colors} onRetry={() => void ticketsQuery.refetch()} message={error} /> : null}
				{!ticketsQuery.isLoading && !error && visibleBets.length === 0 && !ticketsQuery.hasNextPage ? <EmptyTickets colors={colors} filtered={filter !== "all"} /> : null}
				{visibleBets.map((bet) => <TicketCard bet={bet} colors={colors} isCanceling={cancelingBetId === bet.id} key={bet.id} onCancel={() => cancelBet(bet)} />)}
				{ticketsQuery.hasNextPage ? <Pressable disabled={ticketsQuery.isFetchingNextPage} onPress={() => void ticketsQuery.fetchNextPage()} style={[styles.loadMoreButton, { backgroundColor: colors.card, borderColor: colors.border }, ticketsQuery.isFetchingNextPage && { opacity: 0.55 }]}>{ticketsQuery.isFetchingNextPage ? <ActivityIndicator color={colors.accent} /> : <Text style={[styles.loadMoreText, { color: colors.accent }]}>{t("tickets.loadOlder")}</Text>}</Pressable> : null}
			</ScrollView>
		</SafeAreaView>
	);
}

function TicketCard({ bet, colors, isCanceling, onCancel }: { bet: Bet; colors: AppPalette; isCanceling: boolean; onCancel: () => void }) {
	const { t } = useLanguage();
	const status = statusColors(colors, bet.status);
	const gameType = bet.number.length === 3 ? "3D" : "2D";
	const createdAt = new Date(bet.createdAt);
	const dateLabel = Number.isNaN(createdAt.getTime()) ? "" : createdAt.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short" });

	return (
		<View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface, borderWidth: 1, padding: 16 }}>
			<View style={{ alignItems: "center", flexDirection: "row", justifyContent: "space-between" }}>
				<Text style={{ color: colors.textSubtle, fontSize: 11, fontWeight: "900", letterSpacing: 0.9 }}>{gameType} TICKET</Text>
				<View style={{ backgroundColor: status.backgroundColor, borderRadius: appRadius.pill, paddingHorizontal: 10, paddingVertical: 5 }}><Text style={{ color: status.color, fontSize: 10, fontWeight: "900" }}>{statusLabel(t, bet.status).toUpperCase()}</Text></View>
			</View>
			<View style={{ alignItems: "flex-end", flexDirection: "row", justifyContent: "space-between", marginTop: 16 }}>
				<Text style={{ color: colors.live, fontSize: 38, fontWeight: "900", letterSpacing: 1 }}>{bet.number}</Text>
				<View style={{ alignItems: "flex-end" }}><Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: "800" }}>{t("tickets.stake")}</Text><Text style={{ color: colors.text, fontSize: 18, fontWeight: "900", marginTop: 3 }}>{formatAmount(bet.amount)}</Text></View>
			</View>
			<View style={{ borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", marginTop: 15, paddingTop: 12 }}>
				<Text style={{ color: colors.muted, fontSize: 12 }}>{dateLabel}</Text>
				<Text style={{ color: colors.muted, fontSize: 12 }}>{t("tickets.potential", { amount: formatAmount(bet.payout) })}</Text>
			</View>
			{bet.status === "pending" ? <Pressable disabled={isCanceling} onPress={onCancel} style={[styles.cancelButton, { borderColor: colors.danger }, isCanceling && { opacity: 0.55 }]}><Text style={[styles.cancelText, { color: colors.danger }]}>{isCanceling ? t("tickets.cancelling") : t("tickets.cancel")}</Text></Pressable> : null}
		</View>
	);
}

function EmptyTickets({ colors, filtered }: { colors: AppPalette; filtered: boolean }) {
	const { t } = useLanguage();
	return <View style={{ alignItems: "center", backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderStyle: "dashed", borderWidth: 1, gap: 8, padding: 30 }}><View style={{ alignItems: "center", backgroundColor: colors.accentMuted, borderRadius: 18, height: 46, justifyContent: "center", width: 46 }}><Text style={{ color: colors.accent, fontSize: 21, fontWeight: "900" }}>+</Text></View><Text style={{ color: colors.text, fontSize: 16, fontWeight: "900", marginTop: 5 }}>{filtered ? t("tickets.emptyFilteredTitle") : t("tickets.emptyTitle")}</Text><Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" }}>{filtered ? t("tickets.emptyFiltered") : t("tickets.emptyDescription")}</Text></View>;
}

function ErrorCard({ colors, message, onRetry }: { colors: AppPalette; message: string; onRetry: () => void }) {
	const { t } = useLanguage();
	return <View style={{ backgroundColor: colors.dangerSurface, borderColor: colors.danger, borderRadius: appRadius.surface, borderWidth: 1, padding: 14 }}><Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{message}</Text><Pressable onPress={onRetry} style={({ pressed }) => [{ marginTop: 9, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.danger, fontSize: 13, fontWeight: "900" }}>{t("common.retry")}</Text></Pressable></View>;
}

const styles = {
	filters: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
	filter: { borderRadius: appRadius.pill, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8 },
	filterText: { fontSize: 11, fontWeight: "900" },
	cancelButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", marginTop: 14, minHeight: 42 },
	cancelText: { fontSize: 12, fontWeight: "900" },
	loadMoreButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 50 },
	loadMoreText: { fontSize: 13, fontWeight: "900" },
} as const;
