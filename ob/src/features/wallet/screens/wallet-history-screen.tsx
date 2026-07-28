import { router } from "expo-router";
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
import { WalletLedgerRow, WalletStatus } from "@/features/wallet/components/wallet-primitives";
import {
	useWalletLedgerHistoryQuery,
	useWalletRealtime,
	useWalletRequestMutations,
	useWalletRequestsHistoryQuery,
} from "@/features/wallet/hooks/use-wallet";
import type { WalletRequest } from "@/features/wallet/types/wallet.types";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

type HistoryTab = "activity" | "requests";

const formatAmount = (amount: number) => new Intl.NumberFormat("en-US").format(amount);
const formatWhen = (value: string) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "Time unavailable" : date.toLocaleString("en-GB", {
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		month: "short",
	});
};

export default function WalletHistoryScreen() {
	const colors = useAppTheme();
	const [tab, setTab] = useState<HistoryTab>("requests");
	const [localError, setLocalError] = useState<string | null>(null);
	const requestsQuery = useWalletRequestsHistoryQuery(tab === "requests");
	const ledgerQuery = useWalletLedgerHistoryQuery(tab === "activity");
	const { cancelRequest } = useWalletRequestMutations();
	useWalletRealtime();

	const requests = useMemo(() => requestsQuery.data?.pages.flatMap((page) => page.items) ?? [], [requestsQuery.data]);
	const ledger = useMemo(() => ledgerQuery.data?.pages.flatMap((page) => page.items) ?? [], [ledgerQuery.data]);
	const query = tab === "requests" ? requestsQuery : ledgerQuery;
	const error = localError ?? (query.error instanceof Error ? query.error.message : null);
	const cancelingRequestId = cancelRequest.isPending ? cancelRequest.variables ?? null : null;

	const cancel = (request: WalletRequest) => {
		setLocalError(null);
		Alert.alert("Cancel this request?", `The ${formatAmount(request.amount)} ${request.type} request will not be reviewed.`, [
			{ style: "cancel", text: "Keep request" },
			{
				style: "destructive",
				text: "Cancel request",
				onPress: () => {
					void cancelRequest.mutateAsync(request.id).catch((caught) => {
						setLocalError(caught instanceof Error ? caught.message : "Unable to cancel this request.");
					});
				},
			},
		]);
	};

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
		<ScrollView
			contentContainerStyle={styles.content}
			refreshControl={<RefreshControl onRefresh={() => void query.refetch()} refreshing={query.isRefetching} tintColor={colors.accent} />}
		>
			<View style={styles.topRow}>
				<View style={styles.topCopy}><Text style={[styles.eyebrow, { color: colors.accent }]}>WALLET HISTORY</Text><Text style={[styles.title, { color: colors.text }]}>Requests and activity</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Review every wallet request and approved balance movement.</Text></View>
				<Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.backButton, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.backText, { color: colors.text }]}>Back</Text></Pressable>
			</View>

			<View style={styles.tabs}>
				<Tab active={tab === "requests"} colors={colors} label="Requests" onPress={() => setTab("requests")} />
				<Tab active={tab === "activity"} colors={colors} label="Activity" onPress={() => setTab("activity")} />
			</View>

			<View style={[styles.explainer, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.explainerText, { color: colors.muted }]}>{tab === "requests" ? "Requests stay pending until Operations verifies and approves or rejects them." : "Only approved movements appear here. Pending requests do not change your balance."}</Text></View>

			{query.isLoading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 34 }} /> : null}
			{error ? <View style={[styles.notice, { backgroundColor: colors.dangerSurface, borderColor: colors.danger }]}><Text style={[styles.noticeText, { color: colors.danger }]}>{error}</Text><Pressable onPress={() => void query.refetch()}><Text style={[styles.retry, { color: colors.danger }]}>Try again</Text></Pressable></View> : null}

			{!query.isLoading && !error && tab === "requests" && requests.length === 0 ? <EmptyHistory colors={colors} label="No wallet requests yet." /> : null}
			{!query.isLoading && !error && tab === "activity" && ledger.length === 0 ? <EmptyHistory colors={colors} label="No approved wallet activity yet." /> : null}

			{tab === "requests" ? requests.map((request) => <RequestRow canceling={cancelingRequestId === request.id} colors={colors} key={request.id} onCancel={() => cancel(request)} request={request} />) : ledger.map((entry) => <View key={entry.id} style={[styles.ledgerCard, { backgroundColor: colors.card, borderColor: colors.border }]}><WalletLedgerRow colors={colors} entry={entry} formatAmount={formatAmount} formatWhen={formatWhen} /></View>)}

			{query.hasNextPage ? <Pressable disabled={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} style={[styles.loadMoreButton, { backgroundColor: colors.card, borderColor: colors.border }, query.isFetchingNextPage && { opacity: 0.55 }]}>{query.isFetchingNextPage ? <ActivityIndicator color={colors.accent} /> : <Text style={[styles.loadMoreText, { color: colors.accent }]}>Load older {tab === "requests" ? "requests" : "activity"}</Text>}</Pressable> : null}
		</ScrollView>
	</SafeAreaView>;
}

function Tab({ active, colors, label, onPress }: { active: boolean; colors: AppPalette; label: string; onPress: () => void }) {
	return <Pressable onPress={onPress} style={[styles.tab, { backgroundColor: active ? colors.accentMuted : colors.card, borderColor: active ? colors.accent : colors.border }]}><Text style={[styles.tabText, { color: active ? colors.accent : colors.text }]}>{label}</Text></Pressable>;
}

function RequestRow({ canceling, colors, onCancel, request }: { canceling: boolean; colors: AppPalette; onCancel: () => void; request: WalletRequest }) {
	const method = request.paymentMethod === "kpay" ? "KPay" : request.paymentMethod === "wavepay" ? "WavePay" : "Cash";
	return <View style={[styles.requestCard, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={styles.requestHeader}><View style={styles.requestMeta}><Text style={[styles.requestKind, { color: colors.text }]}>{request.type === "deposit" ? "Deposit" : "Withdrawal"}</Text><WalletStatus colors={colors} status={request.status} /></View><Text style={[styles.requestAmount, { color: colors.text }]}>MMK {formatAmount(request.amount)}</Text></View><Text style={[styles.requestDetail, { color: colors.muted }]}>{method} · {formatWhen(request.createdAt)}</Text>{request.reviewNote ? <Text style={[styles.requestDetail, { color: colors.muted }]}>{request.reviewNote}</Text> : null}{request.status === "pending" ? <Pressable disabled={canceling} onPress={onCancel} style={[styles.cancelButton, { borderColor: colors.danger }, canceling && { opacity: 0.5 }]}><Text style={[styles.cancelText, { color: colors.danger }]}>{canceling ? "Cancelling…" : "Cancel request"}</Text></Pressable> : null}</View>;
}

function EmptyHistory({ colors, label }: { colors: AppPalette; label: string }) {
	return <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}><Text style={[styles.emptyText, { color: colors.muted }]}>{label}</Text></View>;
}

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	topRow: { alignItems: "flex-start", flexDirection: "row", gap: 12, justifyContent: "space-between" },
	topCopy: { flex: 1, minWidth: 0 },
	eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2 },
	title: { fontSize: 27, fontWeight: "900", letterSpacing: -0.7, marginTop: 5 },
	subtitle: { fontSize: 13, lineHeight: 19, marginTop: 5 },
	backButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 40, paddingHorizontal: 13 },
	backText: { fontSize: 12, fontWeight: "900" },
	tabs: { flexDirection: "row", gap: 9, marginTop: 2 },
	tab: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flex: 1, justifyContent: "center", minHeight: 46 },
	tabText: { fontSize: 14, fontWeight: "900" },
	explainer: { borderRadius: appRadius.control, borderWidth: 1, padding: 13 },
	explainerText: { fontSize: 12, lineHeight: 18 },
	requestCard: { borderRadius: appRadius.surface, borderWidth: 1, padding: 15 },
	requestHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
	requestMeta: { alignItems: "center", flexDirection: "row", gap: 8 },
	requestKind: { fontSize: 15, fontWeight: "900" },
	requestAmount: { fontSize: 16, fontWeight: "900" },
	requestDetail: { fontSize: 12, lineHeight: 18, marginTop: 7 },
	cancelButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", marginTop: 14, minHeight: 42 },
	cancelText: { fontSize: 12, fontWeight: "900" },
	ledgerCard: { borderRadius: appRadius.surface, borderWidth: 1, paddingHorizontal: 15 },
	empty: { alignItems: "center", borderRadius: appRadius.card, borderStyle: "dashed", borderWidth: 1, padding: 30 },
	emptyText: { fontSize: 13, textAlign: "center" },
	notice: { borderRadius: appRadius.surface, borderWidth: 1, gap: 8, padding: 14 },
	noticeText: { fontSize: 13, lineHeight: 19 },
	retry: { fontSize: 13, fontWeight: "900" },
	loadMoreButton: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 50 },
	loadMoreText: { fontSize: 13, fontWeight: "900" },
} as const;
