import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { requestPlayerPasswordReset } from "@/lib/player-auth";
import { appRadius, useAppTheme } from "@/theme/tokens";

export default function ForgotPasswordScreen() {
	const colors = useAppTheme();
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isSent, setIsSent] = useState(false);

	const submit = async () => {
		const normalizedEmail = email.trim().toLowerCase();
		if (!normalizedEmail) {
			setError("Enter your email address.");
			return;
		}

		setError(null);
		setIsSubmitting(true);
		try {
			await requestPlayerPasswordReset(normalizedEmail);
			setIsSent(true);
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "Unable to send a password reset email.");
		} finally {
			setIsSubmitting(false);
		}
	};

	return <SafeAreaView edges={["top", "bottom"]} style={{ backgroundColor: colors.background, flex: 1 }}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "center", padding: 20 }}><View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderWidth: 1, gap: 14, padding: 22 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>ACCOUNT RECOVERY</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "900", letterSpacing: -0.7 }}>Reset your password</Text><Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>Enter your player email. We will send a reset link that opens this app securely.</Text>{isSent ? <View style={{ backgroundColor: colors.accentMuted, borderColor: colors.accent, borderRadius: appRadius.surface, borderWidth: 1, padding: 14 }}><Text style={{ color: colors.accent, fontSize: 13, lineHeight: 19 }}>If this email belongs to an OB account, a password reset link has been sent. Check your inbox and spam folder.</Text></View> : <><Text style={{ color: colors.mutedStrong, fontSize: 13, fontWeight: "800", marginTop: 8 }}>EMAIL ADDRESS</Text><TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={colors.textSubtle} style={{ backgroundColor: colors.input, borderColor: colors.border, borderRadius: appRadius.control, borderWidth: 1, color: colors.text, fontSize: 16, minHeight: 52, paddingHorizontal: 14 }} value={email} />{error ? <Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{error}</Text> : null}<Pressable disabled={isSubmitting} onPress={() => void submit()} style={({ pressed }) => [{ alignItems: "center", backgroundColor: colors.accent, borderRadius: appRadius.control, justifyContent: "center", marginTop: 4, minHeight: 52, opacity: pressed || isSubmitting ? 0.65 : 1 }]}>{isSubmitting ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={{ color: colors.textOnAccent, fontSize: 15, fontWeight: "900" }}>Send reset link</Text>}</Pressable></>}<Pressable onPress={() => router.replace("/sign-in")} style={({ pressed }) => [{ alignItems: "center", marginTop: 2, minHeight: 42, justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>← Back to sign in</Text></Pressable></View></KeyboardAvoidingView></SafeAreaView>;
}
