import { useCallback, useEffect, useMemo, useState } from "react";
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
import { ApiError, playerApiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

type BetStatus = "cancelled" | "lost" | "pending" | "won";
type TicketFilter = "all" | BetStatus;

type Bet = {
	amount: number;
	createdAt: string;
	id: string;
	number: string;
	payout: number;
	status: BetStatus;
};

const formatAmount = (value: number) => new Intl.NumberFormat("en-US").format(value);

const statusLabel: Record<BetStatus, string> = {
	cancelled: "Cancelled",
	lost: "Lost",
	pending: "Pending",
	won: "Won",
};

const statusColors = (colors: AppPalette, status: BetStatus) => {
	if (status === "won") return { backgroundColor: colors.accentMuted, color: colors.accent };
	if (status === "lost" || status === "cancelled") return { backgroundColor: colors.dangerSurface, color: colors.danger };
	return { backgroundColor: colors.surface, color: colors.mutedStrong };
};

export default function TicketsScreen() {
	const colors = useAppTheme();
	const [bets, setBets] = useState<Bet[]>([]);
	const [filter, setFilter] = useState<TicketFilter>("all");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [cancelingBetId, setCancelingBetId] = useState<string | null>(null);

	const pendingCount = useMemo(() => bets.filter((bet) => bet.status === "pending").length, [bets]);
	const visibleBets = useMemo(() => bets.filter((bet) => filter === "all" || bet.status === filter), [bets, filter]);

	const loadBets = useCallback(async (refresh = false) => {
		if (refresh) setIsRefreshing(true);
		else setIsLoading(true);
		setError(null);

		try {
			setBets(await playerApiFetch<Bet[]>("/player/bets?limit=30"));
		} catch (caught) {
			if (caught instanceof ApiError && caught.status === 401) await authClient.signOut();
			setError(caught instanceof Error ? caught.message : "Unable to load your tickets.");
		} finally {
			setIsLoading(false);
			setIsRefreshing(false);
		}
	}, []);

	const cancelBet = (bet: Bet) => {
		Alert.alert("Cancel this ticket?", `${bet.number} will be cancelled and ${formatAmount(bet.amount)} will be returned only if the market is still open.`, [
			{ style: "cancel", text: "Keep ticket" },
			{
				style: "destructive",
				text: "Cancel ticket",
				onPress: () => {
					void (async () => {
						setCancelingBetId(bet.id);
						setError(null);
						try {
							await playerApiFetch(`/player/bets/${bet.id}/cancel`, { method: "POST" });
							await loadBets(true);
						} catch (caught) {
							if (caught instanceof ApiError && caught.status === 401) await authClient.signOut();
							setError(caught instanceof Error ? caught.message : "Unable to cancel this ticket.");
						} finally {
							setCancelingBetId(null);
						}
					})();
				},
			},
		]);
	};

	useEffect(() => {
		const timer = setTimeout(() => void loadBets(), 0);
		return () => clearTimeout(timer);
	}, [loadBets]);

	return (
		<SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
			<ScrollView
				contentContainerStyle={{ gap: 14, padding: 20, paddingBottom: 40 }}
				refreshControl={<RefreshControl onRefresh={() => void loadBets(true)} refreshing={isRefreshing} tintColor={colors.accent} />}
			>
				<Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>BETTING HISTORY</Text>
				<Text style={{ color: colors.text, fontSize: 28, fontWeight: "900", letterSpacing: -0.7 }}>My tickets</Text>
				<Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>Every ticket and its settlement status, straight from the server.</Text>

				<View style={{ alignItems: "center", backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", marginTop: 4, padding: 16 }}>
					<View><Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: "900", letterSpacing: 0.9 }}>OPEN TICKETS</Text><Text style={{ color: colors.text, fontSize: 25, fontWeight: "900", marginTop: 4 }}>{pendingCount}</Text></View>
					<View style={{ backgroundColor: colors.accentMuted, borderRadius: appRadius.pill, paddingHorizontal: 11, paddingVertical: 7 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900" }}>LIVE STATUS</Text></View>
				</View>
				<View style={styles.filters}>{(["all", "pending", "won", "lost", "cancelled"] as const).map((value) => <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filter, { backgroundColor: filter === value ? colors.accentMuted : colors.card, borderColor: filter === value ? colors.accent : colors.border }]}><Text style={[styles.filterText, { color: filter === value ? colors.accent : colors.text }]}>{value === "all" ? "All" : statusLabel[value]}</Text></Pressable>)}</View>

				{isLoading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 30 }} /> : null}
				{error ? <ErrorCard colors={colors} onRetry={() => void loadBets()} message={error} /> : null}
				{!isLoading && !error && visibleBets.length === 0 ? <EmptyTickets colors={colors} filtered={filter !== "all"} /> : null}
				{visibleBets.map((bet) => <TicketCard bet={bet} colors={colors} isCanceling={cancelingBetId === bet.id} key={bet.id} onCancel={() => cancelBet(bet)} />)}
			</ScrollView>
		</SafeAreaView>
	);
}

function TicketCard({ bet, colors, isCanceling, onCancel }: { bet: Bet; colors: AppPalette; isCanceling: boolean; onCancel: () => void }) {
	const status = statusColors(colors, bet.status);
	const gameType = bet.number.length === 3 ? "3D" : "2D";
	const createdAt = new Date(bet.createdAt);
	const dateLabel = Number.isNaN(createdAt.getTime()) ? "" : createdAt.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short" });

	return (
		<View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.surface, borderWidth: 1, padding: 16 }}>
			<View style={{ alignItems: "center", flexDirection: "row", justifyContent: "space-between" }}>
				<Text style={{ color: colors.textSubtle, fontSize: 11, fontWeight: "900", letterSpacing: 0.9 }}>{gameType} TICKET</Text>
				<View style={{ backgroundColor: status.backgroundColor, borderRadius: appRadius.pill, paddingHorizontal: 10, paddingVertical: 5 }}><Text style={{ color: status.color, fontSize: 10, fontWeight: "900" }}>{statusLabel[bet.status].toUpperCase()}</Text></View>
			</View>
			<View style={{ alignItems: "flex-end", flexDirection: "row", justifyContent: "space-between", marginTop: 16 }}>
				<Text style={{ color: colors.live, fontSize: 38, fontWeight: "900", letterSpacing: 1 }}>{bet.number}</Text>
				<View style={{ alignItems: "flex-end" }}><Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: "800" }}>STAKE</Text><Text style={{ color: colors.text, fontSize: 18, fontWeight: "900", marginTop: 3 }}>{formatAmount(bet.amount)}</Text></View>
			</View>
			<View style={{ borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", marginTop: 15, paddingTop: 12 }}>
				<Text style={{ color: colors.muted, fontSize: 12 }}>{dateLabel}</Text>
				<Text style={{ color: colors.muted, fontSize: 12 }}>Potential {formatAmount(bet.payout)}</Text>
			</View>
			{bet.status === "pending" ? <Pressable disabled={isCanceling} onPress={onCancel} style={[styles.cancelButton, { borderColor: colors.danger }, isCanceling && { opacity: 0.55 }]}><Text style={[styles.cancelText, { color: colors.danger }]}>{isCanceling ? "Cancelling…" : "Cancel ticket"}</Text></Pressable> : null}
		</View>
	);
}

function EmptyTickets({ colors, filtered }: { colors: AppPalette; filtered: boolean }) {
	return <View style={{ alignItems: "center", backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderStyle: "dashed", borderWidth: 1, gap: 8, padding: 30 }}><View style={{ alignItems: "center", backgroundColor: colors.accentMuted, borderRadius: 18, height: 46, justifyContent: "center", width: 46 }}><Text style={{ color: colors.accent, fontSize: 21, fontWeight: "900" }}>+</Text></View><Text style={{ color: colors.text, fontSize: 16, fontWeight: "900", marginTop: 5 }}>{filtered ? "No matching tickets" : "No tickets yet"}</Text><Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" }}>{filtered ? "Try another status filter." : "Your 2D and 3D tickets will appear here after they are placed."}</Text></View>;
}

function ErrorCard({ colors, message, onRetry }: { colors: AppPalette; message: string; onRetry: () => void }) {
	return <View style={{ backgroundColor: colors.dangerSurface, borderColor: colors.danger, borderRadius: appRadius.surface, borderWidth: 1, padding: 14 }}><Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{message}</Text><Pressable onPress={onRetry} style={({ pressed }) => [{ marginTop: 9, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.danger, fontSize: 13, fontWeight: "900" }}>Try again</Text></Pressable></View>;
}

const styles = {
	filters: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
	filter: { borderRadius: appRadius.pill, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8 },
	filterText: { fontSize: 11, fontWeight: "900" },
	cancelButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", marginTop: 14, minHeight: 42 },
	cancelText: { fontSize: 12, fontWeight: "900" },
} as const;
