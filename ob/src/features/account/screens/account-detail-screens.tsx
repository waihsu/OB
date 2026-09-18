import { useEffect, useRef, useState, type ReactNode } from "react";
import { router } from "expo-router";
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
import { SafeAreaView } from "react-native-safe-area-context";
import { LanguageToggle } from "@/components/language-toggle";
import { useAccountMutations, useAccountOverviewQuery } from "@/features/account/hooks/use-account";
import type { PlayerSession } from "@/features/account/types/account.types";
import { useLanguage } from "@/i18n/language";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

const emptySessions: PlayerSession[] = [];

export function AccountProfileScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const accountQuery = useAccountOverviewQuery();
	const { updateName } = useAccountMutations();
	const profile = accountQuery.data?.profile;
	const loadedNameRef = useRef<string | null>(null);
	const [nameDraft, setNameDraft] = useState("");
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!profile?.name) return;
		if (loadedNameRef.current === null || nameDraft === loadedNameRef.current) setNameDraft(profile.name);
		loadedNameRef.current = profile.name;
	}, [nameDraft, profile?.name]);

	const saveProfile = async () => {
		const name = nameDraft.trim();
		if (name.length < 2) {
			setError(t("account.displayNameTooShort"));
			return;
		}
		setError(null);
		setNotice(null);
		try {
			const next = await updateName.mutateAsync(name);
			setNameDraft(next.name);
			loadedNameRef.current = next.name;
			setNotice(t("account.profileUpdated"));
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : t("account.profileUpdateFailed"));
		}
	};

	return <AccountDetailLayout badge="PROFILE" description={t("account.profileDescription")} title={t("account.profile")}>
		{accountQuery.isLoading ? <LoadingState colors={colors} /> : <>
			<DetailCard colors={colors}>
				<Text style={styles.fieldLabel(colors)}>{t("account.displayName")}</Text>
				<TextInput autoCapitalize="words" maxLength={80} onChangeText={setNameDraft} placeholder={t("account.displayNamePlaceholder")} placeholderTextColor={colors.textSubtle} style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={nameDraft} />
				<Text style={[styles.hint, { color: colors.muted }]}>{profile?.email ?? ""}</Text>
				<PrimaryButton colors={colors} disabled={updateName.isPending || nameDraft.trim() === profile?.name} label={t("account.saveProfile")} loading={updateName.isPending} onPress={() => void saveProfile()} />
			</DetailCard>
			<SectionLabel colors={colors} label={t("account.language")} />
			<DetailCard colors={colors} horizontal>
				<View style={{ flex: 1, minWidth: 0 }}><Text style={styles.cardTitle(colors)}>{t("account.language")}</Text><Text style={[styles.hint, { color: colors.muted }]}>{t("account.languageHint")}</Text></View>
				<LanguageToggle />
			</DetailCard>
			<Feedback colors={colors} error={error} notice={notice} />
		</>}
	</AccountDetailLayout>;
}

export function AccountSecurityScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const accountQuery = useAccountOverviewQuery();
	const { changePassword } = useAccountMutations();
	const security = accountQuery.data?.security;
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const updatePassword = async () => {
		if (newPassword.length < 8) {
			setError(t("account.passwordTooShort"));
			return;
		}
		if (newPassword !== confirmation) {
			setError(t("account.passwordMismatch"));
			return;
		}
		setError(null);
		setNotice(null);
		try {
			await changePassword.mutateAsync({ currentPassword, newPassword });
			setCurrentPassword("");
			setNewPassword("");
			setConfirmation("");
			setNotice(t("account.passwordUpdated"));
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : t("account.passwordUpdateFailed"));
		}
	};

	return <AccountDetailLayout badge="SECURITY" description={t("account.securityDescription")} title={t("account.accountSecurity")}>
		{accountQuery.isLoading ? <LoadingState colors={colors} /> : <>
			<DetailCard colors={colors}>
				<Text style={styles.cardTitle(colors)}>{t("account.signInMethods")}</Text>
				<Text style={[styles.hint, { color: colors.muted }]}>{t("account.signInMethodsHint")}</Text>
				<View style={styles.providerList}>{(security?.linkedProviders ?? []).map((provider) => <View key={provider} style={[styles.provider, { backgroundColor: colors.surface }]}><View style={[styles.providerCheck, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "900" }}>✓</Text></View><Text style={{ color: colors.text, flex: 1, fontSize: 13, fontWeight: "800" }}>{providerLabel(provider)}</Text></View>)}</View>
			</DetailCard>
			<SectionLabel colors={colors} label={t("account.changePassword")} />
			{security?.hasPassword ? <DetailCard colors={colors}>
				<Text style={styles.fieldLabel(colors)}>{t("account.currentPassword")}</Text>
				<PasswordInput colors={colors} onChangeText={setCurrentPassword} placeholder={t("account.currentPassword")} value={currentPassword} />
				<Text style={styles.fieldLabel(colors)}>{t("account.newPassword")}</Text>
				<PasswordInput colors={colors} onChangeText={setNewPassword} placeholder={t("account.newPasswordHint")} value={newPassword} />
				<Text style={styles.fieldLabel(colors)}>{t("account.confirmPassword")}</Text>
				<PasswordInput colors={colors} onChangeText={setConfirmation} placeholder={t("account.confirmPassword")} value={confirmation} />
				<PrimaryButton colors={colors} disabled={changePassword.isPending || !currentPassword || !newPassword || !confirmation} label={t("account.updatePassword")} loading={changePassword.isPending} onPress={() => void updatePassword()} />
			</DetailCard> : <DetailCard colors={colors}><Text style={[styles.hint, { color: colors.muted }]}>{t("account.passwordUnavailable")}</Text></DetailCard>}
			<Feedback colors={colors} error={error} notice={notice} />
		</>}
	</AccountDetailLayout>;
}

export function AccountDevicesScreen() {
	const colors = useAppTheme();
	const { t } = useLanguage();
	const accountQuery = useAccountOverviewQuery();
	const { revokeOtherSessions } = useAccountMutations();
	const sessions = accountQuery.data?.sessions ?? emptySessions;
	const otherSessionCount = sessions.filter((session) => !session.isCurrent).length;
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const confirmRevoke = () => {
		if (otherSessionCount === 0) {
			setNotice(t("account.noOtherDevices"));
			return;
		}
		Alert.alert(t("account.signOutOtherDevices"), t("account.signOutOtherDevicesHint", { count: otherSessionCount }), [
			{ style: "cancel", text: t("common.close") },
			{ style: "destructive", text: t("account.signOutOthers"), onPress: () => void revoke() },
		]);
	};
	const revoke = async () => {
		setError(null);
		setNotice(null);
		try {
			const result = await revokeOtherSessions.mutateAsync();
			setNotice(t("account.sessionsRevoked", { count: result.revokedCount }));
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : t("account.sessionsRevokeFailed"));
		}
	};

	return <AccountDetailLayout badge="DEVICES" description={t("account.devicesDescription")} title={t("account.activeDevices")}>
		{accountQuery.isLoading ? <LoadingState colors={colors} /> : <>
			<DetailCard colors={colors}>
				<View style={styles.devicesHeader}><View><Text style={styles.cardTitle(colors)}>{t("account.signedInDevices")}</Text><Text style={[styles.hint, { color: colors.muted }]}>{t("account.activeSessionCount", { count: sessions.length })}</Text></View><View style={[styles.countPill, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900" }}>{otherSessionCount}</Text></View></View>
				<View style={styles.sessionList}>{sessions.map((session) => <DeviceRow colors={colors} key={session.id} session={session} />)}</View>
				<Pressable accessibilityRole="button" disabled={revokeOtherSessions.isPending || otherSessionCount === 0} onPress={confirmRevoke} style={({ pressed }) => [styles.outlineButton, { borderColor: colors.danger, opacity: pressed || revokeOtherSessions.isPending || otherSessionCount === 0 ? 0.46 : 1 }]}>{revokeOtherSessions.isPending ? <ActivityIndicator color={colors.danger} /> : <Text style={{ color: colors.danger, fontSize: 13, fontWeight: "900" }}>{t("account.signOutOthers")}</Text>}</Pressable>
			</DetailCard>
			<Feedback colors={colors} error={error} notice={notice} />
		</>}
	</AccountDetailLayout>;
}

function AccountDetailLayout({ badge, children, description, title }: { badge: string; children: ReactNode; description: string; title: string }) {
	const colors = useAppTheme();
	const accountQuery = useAccountOverviewQuery();
	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl onRefresh={() => void accountQuery.refetch()} refreshing={accountQuery.isRefetching} tintColor={colors.accent} />}><Pressable accessibilityRole="button" onPress={() => router.back()} style={({ pressed }) => [styles.back, { borderColor: colors.border, opacity: pressed ? 0.65 : 1 }]}><Text style={{ color: colors.text, fontSize: 13, fontWeight: "800" }}>‹</Text><Text style={{ color: colors.text, fontSize: 13, fontWeight: "800" }}>Back</Text></Pressable><Text style={[styles.eyebrow, { color: colors.accent }]}>{badge}</Text><Text style={[styles.title, { color: colors.text }]}>{title}</Text><Text style={[styles.subtitle, { color: colors.muted }]}>{description}</Text>{children}</ScrollView></SafeAreaView>;
}

function DetailCard({ children, colors, horizontal = false }: { children: ReactNode; colors: AppPalette; horizontal?: boolean }) {
	return <View style={[styles.card, horizontal && styles.horizontalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>{children}</View>;
}

function SectionLabel({ colors, label }: { colors: AppPalette; label: string }) {
	return <Text style={[styles.sectionLabel, { color: colors.textSubtle }]}>{label.toUpperCase()}</Text>;
}

function PrimaryButton({ colors, disabled, label, loading, onPress }: { colors: AppPalette; disabled: boolean; label: string; loading: boolean; onPress: () => void }) {
	return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.primaryButton, { backgroundColor: colors.accent, opacity: disabled || pressed ? 0.55 : 1 }]}>{loading ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={{ color: colors.textOnAccent, fontSize: 14, fontWeight: "900" }}>{label}</Text>}</Pressable>;
}

function PasswordInput({ colors, onChangeText, placeholder, value }: { colors: AppPalette; onChangeText: (value: string) => void; placeholder: string; value: string }) {
	return <TextInput autoCapitalize="none" autoCorrect={false} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSubtle} secureTextEntry style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} value={value} />;
}

function DeviceRow({ colors, session }: { colors: AppPalette; session: PlayerSession }) {
	const { t } = useLanguage();
	const device = session.userAgent?.split("(")[0].trim() || t("account.unknownDevice");
	return <View style={[styles.device, { backgroundColor: colors.surface }]}><View style={[styles.deviceDot, { backgroundColor: session.isCurrent ? colors.accent : colors.borderStrong }]} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: colors.text, fontSize: 13, fontWeight: "900" }}>{session.isCurrent ? t("account.thisDevice") : device}</Text><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{session.ipAddress ?? t("account.ipUnavailable")} · {formatDate(session.createdAt)}</Text></View>{session.isCurrent ? <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "900" }}>{t("account.current")}</Text> : null}</View>;
}

function Feedback({ colors, error, notice }: { colors: AppPalette; error: string | null; notice: string | null }) {
	if (!error && !notice) return null;
	const isError = Boolean(error);
	return <View style={[styles.feedback, { backgroundColor: isError ? colors.dangerSurface : colors.accentMuted, borderColor: isError ? colors.danger : colors.accent }]}><Text style={{ color: isError ? colors.danger : colors.accent, fontSize: 13, lineHeight: 19 }}>{error ?? notice}</Text></View>;
}

function LoadingState({ colors }: { colors: AppPalette }) {
	return <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 34 }} />;
}

const formatDate = (value: string) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short" });
};

const providerLabel = (provider: string) => provider === "credential" ? "Email and password" : provider === "google" ? "Google" : provider;

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	back: { alignItems: "center" as const, alignSelf: "flex-start" as const, borderRadius: appRadius.pill, borderWidth: 1, flexDirection: "row" as const, gap: 5, minHeight: 36, paddingHorizontal: 11 },
	eyebrow: { fontSize: 11, fontWeight: "900" as const, letterSpacing: 1.3, marginTop: 6 },
	title: { fontSize: 29, fontWeight: "900" as const, letterSpacing: -0.7, marginTop: -5 },
	subtitle: { fontSize: 14, lineHeight: 21, marginTop: -6 },
	sectionLabel: { fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.9, marginTop: 8 },
	card: { borderRadius: appRadius.card, borderWidth: 1, gap: 11, padding: 16 },
	horizontalCard: { alignItems: "center" as const, flexDirection: "row" as const },
	cardTitle: (colors: AppPalette) => ({ color: colors.text, fontSize: 15, fontWeight: "900" as const }),
	fieldLabel: (colors: AppPalette) => ({ color: colors.textSubtle, fontSize: 10, fontWeight: "900" as const, letterSpacing: 0.9 }),
	hint: { fontSize: 12, lineHeight: 18, marginTop: 2 },
	input: { borderRadius: appRadius.control, borderWidth: 1, fontSize: 14, minHeight: 50, paddingHorizontal: 13 },
	primaryButton: { alignItems: "center" as const, borderRadius: appRadius.control, justifyContent: "center" as const, marginTop: 4, minHeight: 49 },
	providerList: { gap: 8, marginTop: 4 },
	provider: { alignItems: "center" as const, borderRadius: appRadius.control, flexDirection: "row" as const, gap: 10, minHeight: 48, paddingHorizontal: 12 },
	providerCheck: { alignItems: "center" as const, borderRadius: 9, height: 24, justifyContent: "center" as const, width: 24 },
	devicesHeader: { alignItems: "center" as const, flexDirection: "row" as const, justifyContent: "space-between" as const },
	countPill: { alignItems: "center" as const, borderRadius: appRadius.pill, justifyContent: "center" as const, minWidth: 30, paddingHorizontal: 9, paddingVertical: 7 },
	sessionList: { gap: 8, marginTop: 3 },
	device: { alignItems: "center" as const, borderRadius: appRadius.control, flexDirection: "row" as const, gap: 10, minHeight: 62, paddingHorizontal: 12 },
	deviceDot: { borderRadius: 5, height: 10, width: 10 },
	outlineButton: { alignItems: "center" as const, borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center" as const, marginTop: 5, minHeight: 47 },
	feedback: { borderRadius: appRadius.surface, borderWidth: 1, padding: 14 },
} as const;
