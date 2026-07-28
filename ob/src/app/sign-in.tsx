import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
	ActivityIndicator,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	Text,
	TextInput,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { LanguageToggle } from "@/components/language-toggle";
import { useLanguage } from "@/i18n/language";
import { useMountedRef } from "@/lib/use-mounted-ref";
import { appRadius, useAppTheme } from "@/theme/tokens";

export default function SignInScreen() {
	const { data: session, isPending } = authClient.useSession();
	const colors = useAppTheme();
	const { t } = useLanguage();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
	const mountedRef = useMountedRef();

	if (!isPending && session?.session) {
		return <Redirect href="/(player)/(tabs)/home" />;
	}

	const continueToPlayerHome = async () => {
		const nextSession = await authClient.getSession();

		if (!nextSession.data?.session) {
			if (mountedRef.current) setError("Sign-in finished, but this device did not receive a session. Please try again.");
			return false;
		}

		return true;
	};

	const handleSignIn = async () => {
		if (!email.trim() || !password) {
			setError("Enter your email and password.");
			return;
		}

		setError(null);
		setIsSubmitting(true);

		try {
			const result = await authClient.signIn.email({
				email: email.trim().toLowerCase(),
				password,
			});

			if (result.error) {
				if (mountedRef.current) setError(result.error.message || "Unable to sign in.");
				return;
			}

			await continueToPlayerHome();
		} catch {
			if (mountedRef.current) setError("Unable to reach the server. Check your connection and try again.");
		} finally {
			if (mountedRef.current) setIsSubmitting(false);
		}
	};

	const handleGoogleSignIn = async () => {
		setError(null);
		setIsGoogleSubmitting(true);

		try {
			const result = await authClient.signIn.social({
				callbackURL: "/home",
				provider: "google",
			});

			if (result.error) {
				if (mountedRef.current) setError(result.error.message || "Unable to sign in with Google.");
				return;
			}

			await continueToPlayerHome();
		} catch {
			if (mountedRef.current) setError("Google sign-in did not finish. Please try again.");
		} finally {
			if (mountedRef.current) setIsGoogleSubmitting(false);
		}
	};

	return (
		<SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.keyboardView}
			>
				<View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card }]}>
					<View style={[styles.brandMark, { backgroundColor: colors.accentMuted, borderColor: colors.borderStrong }]}>
						<Text style={[styles.brandMarkText, { color: colors.accent }]}>OB</Text>
					</View>
					<View style={styles.languageRow}><Text style={[styles.eyebrow, { color: colors.accent }]}>{t("auth.playerAccess")}</Text><LanguageToggle /></View>
					<Text style={[styles.title, { color: colors.text }]}>{t("auth.welcome")}</Text>
					<Text style={[styles.description, { color: colors.muted }]}>{t("auth.description")}</Text>
					<View style={[styles.securityNotice, { backgroundColor: colors.surface, borderColor: colors.border }]}>
						<View style={[styles.securityDot, { backgroundColor: colors.accent }]} />
						<Text style={[styles.securityText, { color: colors.mutedStrong }]}>{t("auth.secureSession")}</Text>
					</View>

					<View style={styles.form}>
						<Text style={[styles.label, { color: colors.mutedStrong }]}>{t("auth.email")}</Text>
						<TextInput
							autoCapitalize="none"
							autoComplete="email"
							keyboardType="email-address"
							onChangeText={setEmail}
							placeholder="you@example.com"
							placeholderTextColor={colors.textSubtle}
							style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, borderRadius: appRadius.control, color: colors.text }]}
							value={email}
						/>
						<Text style={[styles.label, { color: colors.mutedStrong }]}>{t("auth.password")}</Text>
						<TextInput
							autoComplete="current-password"
							onChangeText={setPassword}
							placeholder="Your password"
							placeholderTextColor={colors.textSubtle}
							secureTextEntry
							style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, borderRadius: appRadius.control, color: colors.text }]}
							value={password}
						/>
						<Pressable onPress={() => router.push("/forgot-password")} style={({ pressed }) => [{ alignSelf: "flex-end", marginTop: -2, paddingVertical: 4, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "800" }}>{t("auth.forgotPassword")}</Text></Pressable>
						{error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
						<Pressable
							disabled={isSubmitting || isGoogleSubmitting}
							onPress={() => void handleSignIn()}
							style={({ pressed }) => [
								styles.submit,
								{ backgroundColor: colors.accent, borderRadius: appRadius.control },
								(pressed || isSubmitting) && styles.submitPressed,
							]}
						>
							{isSubmitting ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.submitText, { color: colors.textOnAccent }]}>{t("auth.signIn")}</Text>}
						</Pressable>
						<View style={styles.divider}>
							<View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
							<Text style={[styles.dividerText, { color: colors.textSubtle }]}>OR</Text>
							<View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
						</View>
						<Pressable
							disabled={isSubmitting || isGoogleSubmitting}
							onPress={() => void handleGoogleSignIn()}
							style={({ pressed }) => [
								styles.googleSubmit,
								{ backgroundColor: colors.cardElevated, borderColor: colors.borderStrong, borderRadius: appRadius.control },
								(pressed || isGoogleSubmitting) && styles.googleSubmitPressed,
							]}
						>
							{isGoogleSubmitting ? (
								<ActivityIndicator color={colors.text} />
							) : (
								<>
									<View style={[styles.googleMarkWrap, { backgroundColor: colors.white }]}><Text style={styles.googleMark}>G</Text></View>
									<Text style={[styles.googleSubmitText, { color: colors.text }]}>{t("auth.continueGoogle")}</Text>
								</>
							)}
						</Pressable>
						<Pressable onPress={() => router.push("/sign-up")} style={({ pressed }) => [{ alignItems: "center", marginTop: 2, minHeight: 42, justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>{t("auth.newPlayer")}</Text></Pressable>
					</View>
				</View>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = {
	safeArea: { flex: 1 },
	keyboardView: { flex: 1, justifyContent: "center", padding: 20 },
	card: {
		borderWidth: 1,
		padding: 22,
	},
	brandMark: {
		alignItems: "center",
		borderRadius: 16,
		borderWidth: 1,
		height: 52,
		justifyContent: "center",
		marginBottom: 24,
		width: 52,
	},
	brandMarkText: { fontSize: 15, fontWeight: "900" },
	eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2 },
	languageRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
	title: { fontSize: 31, fontWeight: "900", letterSpacing: -0.7, marginTop: 8 },
	description: { fontSize: 15, lineHeight: 22, marginTop: 10 },
	securityNotice: { alignItems: "center", borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 9, marginTop: 18, padding: 12 },
	securityDot: { borderRadius: 999, height: 7, width: 7 },
	securityText: { flex: 1, fontSize: 12, lineHeight: 17 },
	form: { gap: 10, marginTop: 24 },
	label: { fontSize: 13, fontWeight: "700", marginTop: 6 },
	input: {
		borderWidth: 1,
		fontSize: 16,
		paddingHorizontal: 14,
		paddingVertical: 14,
	},
	error: { fontSize: 13, lineHeight: 19, marginTop: 4 },
	submit: {
		alignItems: "center",
		height: 52,
		justifyContent: "center",
		marginTop: 14,
	},
	submitPressed: { opacity: 0.7 },
	submitText: { fontSize: 16, fontWeight: "900" },
	divider: { alignItems: "center", flexDirection: "row", gap: 10, marginTop: 6 },
	dividerLine: { flex: 1, height: 1 },
	dividerText: { fontSize: 11, fontWeight: "800", letterSpacing: 1 },
	googleSubmit: {
		alignItems: "center",
		borderWidth: 1,
		flexDirection: "row",
		gap: 10,
		height: 52,
		justifyContent: "center",
	},
	googleSubmitPressed: { opacity: 0.7 },
	googleMarkWrap: { alignItems: "center", borderRadius: 999, height: 23, justifyContent: "center", width: 23 },
	googleMark: { color: "#4285F4", fontSize: 14, fontWeight: "900" },
	googleSubmitText: { fontSize: 16, fontWeight: "800" },
} as const;
