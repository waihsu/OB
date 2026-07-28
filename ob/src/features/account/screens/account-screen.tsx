import { useEffect, useRef, useState } from "react";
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
import { router, type Href } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { LanguageToggle } from "@/components/language-toggle";
import { useLanguage } from "@/i18n/language";
import { useMountedRef } from "@/lib/use-mounted-ref";
import { useAccountMutations, useAccountOverviewQuery } from "@/features/account/hooks/use-account";
import type { PlayerSession } from "@/features/account/types/account.types";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

const formatDate = (value: string) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short", year: "numeric" });
};

const providerLabel = (provider: string) => provider === "credential" ? "Email and password" : provider === "google" ? "Google" : provider;
const emptySessions: PlayerSession[] = [];
// This feature owns the player profile, sign-in security, and active-session mutations.

export default function AccountScreen() {
	const { data: session } = authClient.useSession();
	const colors = useAppTheme();
	const { t } = useLanguage();
	const accountQuery = useAccountOverviewQuery();
	const { changePassword: changePasswordMutation, revokeOtherSessions: revokeOtherSessionsMutation, updateName } = useAccountMutations();
	const profile = accountQuery.data?.profile ?? null;
	const security = accountQuery.data?.security ?? null;
	const sessions = accountQuery.data?.sessions ?? emptySessions;
	const loadedNameRef = useRef<string | null>(null);
	const [nameDraft, setNameDraft] = useState("");
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [localError, setLocalError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [isSigningOut, setIsSigningOut] = useState(false);
	const mountedRef = useMountedRef();
	const error = localError ?? (accountQuery.error instanceof Error ? accountQuery.error.message : null);
	const isLoading = accountQuery.isLoading;
	const isSavingName = updateName.isPending;
	const isChangingPassword = changePasswordMutation.isPending;
	const isRevokingSessions = revokeOtherSessionsMutation.isPending;

	useEffect(() => {
		if (!profile?.name) return;
		if (loadedNameRef.current === null || nameDraft === loadedNameRef.current) setNameDraft(profile.name);
		loadedNameRef.current = profile.name;
	}, [nameDraft, profile?.name]);

	const saveName = async () => {
		const normalizedName = nameDraft.trim();
		if (normalizedName.length < 2) {
			setLocalError("Your display name must contain at least 2 characters.");
			return;
		}

		setLocalError(null);
		setNotice(null);
		try {
			const nextProfile = await updateName.mutateAsync(normalizedName);
			setNameDraft(nextProfile.name);
			loadedNameRef.current = nextProfile.name;
			setNotice("Profile name updated.");
		} catch (caught) {
			setLocalError(caught instanceof Error ? caught.message : "Unable to update your name.");
		}
	};

	const changePassword = async () => {
		if (newPassword.length < 8) {
			setLocalError("Your new password must be at least 8 characters.");
			return;
		}
		if (newPassword !== confirmPassword) {
			setLocalError("The new password and confirmation do not match.");
			return;
		}

		setLocalError(null);
		setNotice(null);
		try {
			await changePasswordMutation.mutateAsync({ currentPassword, newPassword });
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
			setNotice("Password updated. Your other signed-in devices are still active.");
		} catch (caught) {
			setLocalError(caught instanceof Error ? caught.message : "Unable to change your password.");
		}
	};

	const revokeOtherSessions = () => {
		const otherSessionCount = sessions.filter((item) => !item.isCurrent).length;
		if (otherSessionCount === 0) {
			setNotice("There are no other signed-in devices.");
			return;
		}

		Alert.alert("Sign out other devices?", `This will end ${otherSessionCount} other active session${otherSessionCount === 1 ? "" : "s"}. This phone stays signed in.`, [
			{ style: "cancel", text: "Keep sessions" },
			{
				style: "destructive",
				text: "Sign out others",
				onPress: () => {
					void (async () => {
						setLocalError(null);
						setNotice(null);
						try {
							const result = await revokeOtherSessionsMutation.mutateAsync();
							setNotice(`${result.revokedCount} other session${result.revokedCount === 1 ? "" : "s"} signed out.`);
						} catch (caught) {
							setLocalError(caught instanceof Error ? caught.message : "Unable to sign out other devices.");
						}
					})();
				},
			},
		]);
	};

	const handleSignOut = async () => {
		setIsSigningOut(true);
		try {
			await authClient.signOut();
		} finally {
			if (mountedRef.current) setIsSigningOut(false);
		}
	};

	const name = profile?.name ?? session?.user.name ?? "Player";
	const email = profile?.email ?? session?.user.email ?? "";
	const initial = name.trim().charAt(0).toUpperCase() || "P";
	const otherSessionCount = sessions.filter((item) => !item.isCurrent).length;

	return (
		<SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
			<ScrollView contentContainerStyle={{ gap: 14, padding: 20, paddingBottom: 42 }} refreshControl={<RefreshControl onRefresh={() => void accountQuery.refetch()} refreshing={accountQuery.isRefetching} tintColor={colors.accent} />}>
				<Text style={styles.eyebrow(colors)}>PLAYER ACCOUNT</Text>
				<Text style={styles.pageTitle(colors)}>{t("account.accountSecurity")}</Text>
				<Text style={styles.description(colors)}>{t("account.description")}</Text>

				<View style={[styles.identityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
					<View style={[styles.avatar, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 22, fontWeight: "900" }}>{initial}</Text></View>
					<View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: colors.text, fontSize: 20, fontWeight: "900" }}>{name}</Text><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>{email}</Text></View>
					{security?.emailVerified ? <View style={[styles.verifiedBadge, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 10, fontWeight: "900" }}>{t("account.verified")}</Text></View> : null}
				</View>

				{isLoading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 22 }} /> : null}
				{error ? <MessageCard colors={colors} message={error} tone="error" onPress={() => void accountQuery.refetch()} /> : null}
				{notice ? <MessageCard colors={colors} message={notice} tone="notice" /> : null}

				{!isLoading ? <>
					<SectionLabel colors={colors} label={t("account.profile").toUpperCase()} />
					<View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
						<Text style={styles.fieldLabel(colors)}>{t("account.displayName")}</Text>
						<TextInput autoCapitalize="words" maxLength={80} onChangeText={setNameDraft} placeholder="Your name" placeholderTextColor={colors.textSubtle} style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={nameDraft} />
						<Pressable disabled={isSavingName || nameDraft.trim() === profile?.name} onPress={() => void saveName()} style={({ pressed }) => [styles.primaryButton, { backgroundColor: colors.accent, opacity: pressed || isSavingName || nameDraft.trim() === profile?.name ? 0.55 : 1 }]}>
							{isSavingName ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={{ color: colors.textOnAccent, fontSize: 13, fontWeight: "900" }}>{t("account.saveProfile")}</Text>}
						</Pressable>
					</View>

					<SectionLabel colors={colors} label={t("account.language").toUpperCase()} />
					<View style={[styles.languageCard, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={{ flex: 1, minWidth: 0 }}><Text style={styles.cardTitle(colors)}>{t("account.language")}</Text><Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 }}>{t("account.languageHint")}</Text></View><LanguageToggle /></View>

					<SectionLabel colors={colors} label={t("account.signInMethods")} />
					<View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
						<Text style={styles.cardTitle(colors)}>Your account is protected by</Text>
						<View style={styles.providerList}>{(security?.linkedProviders ?? []).map((provider) => <View key={provider} style={[styles.providerRow, { backgroundColor: colors.surface }]}><Text style={{ color: colors.accent, fontSize: 15, fontWeight: "900" }}>✓</Text><Text style={{ color: colors.text, flex: 1, fontSize: 13, fontWeight: "800" }}>{providerLabel(provider)}</Text></View>)}</View>
						{security?.hasPassword ? <View style={{ gap: 9, marginTop: 14 }}>
							<Text style={[styles.fieldLabel(colors), { marginTop: 2 }]}>CHANGE PASSWORD</Text>
							<PasswordField colors={colors} onChangeText={setCurrentPassword} placeholder="Current password" value={currentPassword} />
							<PasswordField colors={colors} onChangeText={setNewPassword} placeholder="New password (8 or more characters)" value={newPassword} />
							<PasswordField colors={colors} onChangeText={setConfirmPassword} placeholder="Confirm new password" value={confirmPassword} />
							<Pressable disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword} onPress={() => void changePassword()} style={({ pressed }) => [styles.secondaryButton, { borderColor: colors.accent, opacity: pressed || isChangingPassword || !currentPassword || !newPassword || !confirmPassword ? 0.55 : 1 }]}>
								{isChangingPassword ? <ActivityIndicator color={colors.accent} /> : <Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>Update password</Text>}
							</Pressable>
						</View> : <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 12 }}>Password sign-in is not enabled for this account. Use your linked provider to sign in.</Text>}
					</View>

					<SectionLabel colors={colors} label={t("account.activeDevices")} />
					<View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
						<View style={{ alignItems: "center", flexDirection: "row", justifyContent: "space-between" }}><View><Text style={styles.cardTitle(colors)}>Signed-in devices</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{sessions.length} active session{sessions.length === 1 ? "" : "s"}</Text></View><View style={[styles.sessionCount, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "900" }}>{otherSessionCount} OTHER</Text></View></View>
						<View style={{ gap: 9, marginTop: 14 }}>{sessions.map((item) => <SessionRow colors={colors} item={item} key={item.id} />)}</View>
						<Pressable disabled={isRevokingSessions || otherSessionCount === 0} onPress={revokeOtherSessions} style={({ pressed }) => [styles.dangerButton, { borderColor: colors.danger, opacity: pressed || isRevokingSessions || otherSessionCount === 0 ? 0.48 : 1 }]}>
							{isRevokingSessions ? <ActivityIndicator color={colors.danger} /> : <Text style={{ color: colors.danger, fontSize: 13, fontWeight: "900" }}>Sign out other devices</Text>}
						</Pressable>
					</View>

					<SectionLabel colors={colors} label={t("account.services")} />
					<Pressable onPress={() => router.push("/wallet" as Href)} style={({ pressed }) => [styles.linkRow, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.68 : 1 }]}><View style={[styles.linkIcon, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontWeight: "900" }}>↗</Text></View><View style={{ flex: 1 }}><Text style={styles.cardTitle(colors)}>{t("account.walletRequests")}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{t("account.walletRequestsHint")}</Text></View><Text style={{ color: colors.accent, fontSize: 20 }}>›</Text></Pressable>
					<Pressable onPress={() => router.push("/(player)/support" as Href)} style={({ pressed }) => [styles.linkRow, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.68 : 1 }]}><View style={[styles.linkIcon, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontWeight: "900" }}>?</Text></View><View style={{ flex: 1 }}><Text style={styles.cardTitle(colors)}>{t("account.supportDesk")}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{t("account.supportDeskHint")}</Text></View><Text style={{ color: colors.accent, fontSize: 20 }}>›</Text></Pressable>

					<Pressable disabled={isSigningOut} onPress={() => void handleSignOut()} style={({ pressed }) => [styles.signOutButton, { borderColor: colors.danger, opacity: pressed || isSigningOut ? 0.7 : 1 }]}>
						{isSigningOut ? <ActivityIndicator color={colors.danger} /> : <Text style={{ color: colors.danger, fontSize: 15, fontWeight: "900" }}>{t("account.signOut")}</Text>}
					</Pressable>
				</> : null}
			</ScrollView>
		</SafeAreaView>
	);
}

function PasswordField({ colors, onChangeText, placeholder, value }: { colors: AppPalette; onChangeText: (value: string) => void; placeholder: string; value: string }) {
	return <TextInput autoCapitalize="none" autoCorrect={false} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSubtle} secureTextEntry style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={value} />;
}

function SessionRow({ colors, item }: { colors: AppPalette; item: PlayerSession }) {
	const { t } = useLanguage();
	const device = item.userAgent?.split("(")[0].trim() || "Unknown device";
	return <View style={[styles.sessionRow, { backgroundColor: colors.surface }]}><View style={[styles.sessionDot, { backgroundColor: item.isCurrent ? colors.accent : colors.borderStrong }]} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: colors.text, fontSize: 12, fontWeight: "800" }}>{item.isCurrent ? t("account.thisDevice") : device}</Text><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{item.ipAddress ?? "IP not available"} · Started {formatDate(item.createdAt)}</Text></View>{item.isCurrent ? <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "900" }}>{t("account.current")}</Text> : null}</View>;
}

function MessageCard({ colors, message, onPress, tone }: { colors: AppPalette; message: string; onPress?: () => void; tone: "error" | "notice" }) {
	const isError = tone === "error";
	return <View style={{ backgroundColor: isError ? colors.dangerSurface : colors.accentMuted, borderColor: isError ? colors.danger : colors.accent, borderRadius: appRadius.surface, borderWidth: 1, padding: 14 }}><Text style={{ color: isError ? colors.danger : colors.accent, fontSize: 13, lineHeight: 19 }}>{message}</Text>{onPress ? <Pressable onPress={onPress} style={({ pressed }) => [{ marginTop: 9, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: isError ? colors.danger : colors.accent, fontSize: 13, fontWeight: "900" }}>Try again</Text></Pressable> : null}</View>;
}

function SectionLabel({ colors, label }: { colors: AppPalette; label: string }) {
	return <Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: "900", letterSpacing: 0.9, marginTop: 7 }}>{label}</Text>;
}

const styles = {
	eyebrow: (colors: AppPalette) => ({ color: colors.accent, fontSize: 11, fontWeight: "900" as const, letterSpacing: 1.3 }),
	pageTitle: (colors: AppPalette) => ({ color: colors.text, fontSize: 28, fontWeight: "900" as const, letterSpacing: -0.7, marginTop: -5 }),
	description: (colors: AppPalette) => ({ color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: -6 }),
	identityCard: { alignItems: "center" as const, borderRadius: appRadius.card, borderWidth: 1, flexDirection: "row" as const, gap: 14, marginTop: 4, padding: 17 },
	avatar: { alignItems: "center" as const, borderRadius: 21, height: 58, justifyContent: "center" as const, width: 58 },
	verifiedBadge: { borderRadius: appRadius.pill, paddingHorizontal: 8, paddingVertical: 6 },
	card: { borderRadius: appRadius.surface, borderWidth: 1, padding: 15 },
	languageCard: { alignItems: "center" as const, borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row" as const, gap: 12, padding: 15 },
	cardTitle: (colors: AppPalette) => ({ color: colors.text, fontSize: 14, fontWeight: "900" as const }),
	fieldLabel: (colors: AppPalette) => ({ color: colors.textSubtle, fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.8, marginBottom: 8 }),
	input: { borderRadius: appRadius.control, borderWidth: 1, fontSize: 14, minHeight: 48, paddingHorizontal: 13 },
	primaryButton: { alignItems: "center" as const, borderRadius: appRadius.control, justifyContent: "center" as const, marginTop: 10, minHeight: 47 },
	secondaryButton: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center" as const, minHeight: 45 },
	providerList: { gap: 7, marginTop: 12 },
	providerRow: { alignItems: "center" as const, borderRadius: 12, flexDirection: "row" as const, gap: 10, minHeight: 43, paddingHorizontal: 12 },
	sessionCount: { borderRadius: appRadius.pill, paddingHorizontal: 8, paddingVertical: 6 },
	sessionRow: { alignItems: "center" as const, borderRadius: 12, flexDirection: "row" as const, gap: 9, minHeight: 57, paddingHorizontal: 12 },
	sessionDot: { borderRadius: 5, height: 10, width: 10 },
	dangerButton: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center" as const, marginTop: 14, minHeight: 45 },
	linkRow: { alignItems: "center" as const, borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row" as const, gap: 12, minHeight: 76, paddingHorizontal: 15 },
	linkIcon: { alignItems: "center" as const, borderRadius: 12, height: 37, justifyContent: "center" as const, width: 37 },
	signOutButton: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center" as const, marginTop: 9, minHeight: 52 },
} as const;
