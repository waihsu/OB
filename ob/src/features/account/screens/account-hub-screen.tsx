import { useState } from "react";
import { router, type Href } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { useAccountOverviewQuery } from "@/features/account/hooks/use-account";
import { useLanguage } from "@/i18n/language";
import { appRadius, useAppTheme } from "@/theme/tokens";

export default function AccountHubScreen() {
	const { data: session } = authClient.useSession();
	const colors = useAppTheme();
	const { t } = useLanguage();
	const accountQuery = useAccountOverviewQuery();
	const profile = accountQuery.data?.profile;
	const security = accountQuery.data?.security;
	const name = profile?.name ?? session?.user.name ?? "Player";
	const email = profile?.email ?? session?.user.email ?? "";
	const initial = name.trim().charAt(0).toUpperCase() || "P";
	const sessionCount = accountQuery.data?.sessions.length ?? 0;
	const [isSigningOut, setIsSigningOut] = useState(false);
	const signOut = async () => {
		setIsSigningOut(true);
		try {
			await authClient.signOut();
		} finally {
			setIsSigningOut(false);
		}
	};

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
		<ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={accountQuery.isRefetching} onRefresh={() => void accountQuery.refetch()} tintColor={colors.accent} />}>
			<Text style={[styles.eyebrow, { color: colors.accent }]}>PLAYER ACCOUNT</Text>
			<Text style={[styles.title, { color: colors.text }]}>{t("nav.account")}</Text>
			<Text style={[styles.subtitle, { color: colors.muted }]}>{t("account.description")}</Text>

			<View style={[styles.identityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
				<View style={[styles.avatar, { backgroundColor: colors.accentMuted }]}><Text style={[styles.avatarText, { color: colors.accent }]}>{initial}</Text></View>
				<View style={styles.identityCopy}><Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{name}</Text><Text numberOfLines={1} style={[styles.email, { color: colors.muted }]}>{email}</Text></View>
				{security?.emailVerified ? <View style={[styles.verified, { backgroundColor: colors.accentMuted }]}><Text style={[styles.verifiedText, { color: colors.accent }]}>{t("account.verified")}</Text></View> : null}
			</View>

			{accountQuery.isLoading ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} /> : null}
			{accountQuery.error ? <Text style={[styles.error, { color: colors.danger }]}>{accountQuery.error instanceof Error ? accountQuery.error.message : t("home.unavailable")}</Text> : null}

			<Text style={[styles.sectionLabel, { color: colors.textSubtle }]}>{t("account.accountSettings")}</Text>
			<View style={styles.group}>
				<AccountRow colors={colors} description={t("account.profileDescription")} icon="●" onPress={() => router.push("/(player)/account-profile" as Href)} title={t("account.profile")} />
				<AccountRow colors={colors} description={security?.hasPassword ? t("account.securityWithPassword") : t("account.securityWithoutPassword")} icon="✓" onPress={() => router.push("/(player)/account-security" as Href)} title={t("account.accountSecurity")} />
				<AccountRow colors={colors} description={t("account.activeSessionCount", { count: sessionCount })} icon="◉" onPress={() => router.push("/(player)/account-devices" as Href)} title={t("account.activeDevices")} />
			</View>

			<Text style={[styles.sectionLabel, { color: colors.textSubtle }]}>{t("account.services")}</Text>
			<View style={styles.group}>
				<AccountRow colors={colors} description={t("account.walletRequestsHint")} icon="↗" onPress={() => router.push("/(player)/(tabs)/wallet" as Href)} title={t("account.walletRequests")} />
				<AccountRow colors={colors} description={t("account.supportDeskHint")} icon="?" onPress={() => router.push("/(player)/support" as Href)} title={t("account.supportDesk")} />
			</View>
			<Pressable accessibilityRole="button" disabled={isSigningOut} onPress={() => void signOut()} style={({ pressed }) => [styles.signOut, { borderColor: colors.danger, opacity: pressed || isSigningOut ? 0.55 : 1 }]}><Text style={{ color: colors.danger, fontSize: 14, fontWeight: "900" }}>{isSigningOut ? "…" : t("account.signOut")}</Text></Pressable>
		</ScrollView>
	</SafeAreaView>;
}

function AccountRow({ colors, description, icon, onPress, title }: { colors: ReturnType<typeof useAppTheme>; description: string; icon: string; onPress: () => void; title: string }) {
	return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.68 : 1 }]}><View style={[styles.rowIcon, { backgroundColor: colors.accentMuted }]}><Text style={[styles.rowIconText, { color: colors.accent }]}>{icon}</Text></View><View style={styles.rowCopy}><Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text><Text numberOfLines={1} style={[styles.rowDescription, { color: colors.muted }]}>{description}</Text></View><Text style={[styles.chevron, { color: colors.accent }]}>›</Text></Pressable>;
}

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	eyebrow: { fontSize: 11, fontWeight: "900" as const, letterSpacing: 1.3 },
	title: { fontSize: 30, fontWeight: "900" as const, letterSpacing: -0.7, marginTop: -5 },
	subtitle: { fontSize: 14, lineHeight: 21, marginTop: -6 },
	identityCard: { alignItems: "center" as const, borderRadius: appRadius.card, borderWidth: 1, flexDirection: "row" as const, gap: 14, marginTop: 4, padding: 17 },
	avatar: { alignItems: "center" as const, borderRadius: 21, height: 58, justifyContent: "center" as const, width: 58 },
	avatarText: { fontSize: 22, fontWeight: "900" as const },
	identityCopy: { flex: 1, minWidth: 0 },
	name: { fontSize: 20, fontWeight: "900" as const },
	email: { fontSize: 13, marginTop: 4 },
	verified: { borderRadius: appRadius.pill, paddingHorizontal: 8, paddingVertical: 6 },
	verifiedText: { fontSize: 10, fontWeight: "900" as const },
	group: { gap: 9 },
	sectionLabel: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.9, marginTop: 8 },
	row: { alignItems: "center" as const, borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row" as const, gap: 12, minHeight: 78, paddingHorizontal: 15 },
	rowIcon: { alignItems: "center" as const, borderRadius: 12, height: 38, justifyContent: "center" as const, width: 38 },
	rowIconText: { fontSize: 16, fontWeight: "900" as const },
	rowCopy: { flex: 1, minWidth: 0 },
	rowTitle: { fontSize: 15, fontWeight: "900" as const },
	rowDescription: { fontSize: 12, marginTop: 4 },
	chevron: { fontSize: 23, fontWeight: "500" as const },
	error: { fontSize: 13, lineHeight: 19 },
	signOut: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center" as const, marginTop: 8, minHeight: 51 },
} as const;
