import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { resetPlayerPassword } from "@/lib/player-auth";
import { useMountedRef } from "@/lib/use-mounted-ref";
import { appRadius, useAppTheme } from "@/theme/tokens";

export default function ResetPasswordScreen() {
	const colors = useAppTheme();
	const params = useLocalSearchParams<{ error?: string; token?: string }>();
	const token = Array.isArray(params.token) ? params.token[0] : params.token;
	const [password, setPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [error, setError] = useState(params.error ? "This password reset link is invalid or has expired." : null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isComplete, setIsComplete] = useState(false);
	const mountedRef = useMountedRef();

	useEffect(() => {
		if (!isComplete) return;
		const redirectTimer = setTimeout(() => router.replace("/sign-in"), 900);
		return () => clearTimeout(redirectTimer);
	}, [isComplete]);

	const submit = async () => {
		if (!token) {
			setError("This password reset link is missing its security token. Request another link.");
			return;
		}
		if (password.length < 8) {
			setError("Your new password must be at least 8 characters.");
			return;
		}
		if (password !== confirmation) {
			setError("The new password and confirmation do not match.");
			return;
		}

		setError(null);
		setIsSubmitting(true);
		try {
			await resetPlayerPassword({ newPassword: password, token });
			if (mountedRef.current) setIsComplete(true);
		} catch (caught) {
			if (mountedRef.current) setError(caught instanceof Error ? caught.message : "Unable to reset your password.");
		} finally {
			if (mountedRef.current) setIsSubmitting(false);
		}
	};

	return <SafeAreaView edges={["top", "bottom"]} style={{ backgroundColor: colors.background, flex: 1 }}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "center", padding: 20 }}><View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderWidth: 1, gap: 14, padding: 22 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>ACCOUNT RECOVERY</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "900", letterSpacing: -0.7 }}>Choose a new password</Text><Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>For your security, resetting your password signs out your other active sessions.</Text>{isComplete ? <View style={{ backgroundColor: colors.accentMuted, borderColor: colors.accent, borderRadius: appRadius.surface, borderWidth: 1, padding: 14 }}><Text style={{ color: colors.accent, fontSize: 13, lineHeight: 19 }}>Password updated. Redirecting to sign in…</Text></View> : <><Text style={{ color: colors.mutedStrong, fontSize: 13, fontWeight: "800", marginTop: 8 }}>NEW PASSWORD</Text><PasswordInput colors={colors} onChangeText={setPassword} placeholder="At least 8 characters" value={password} /><Text style={{ color: colors.mutedStrong, fontSize: 13, fontWeight: "800" }}>CONFIRM NEW PASSWORD</Text><PasswordInput colors={colors} onChangeText={setConfirmation} placeholder="Type it again" value={confirmation} />{error ? <Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{error}</Text> : null}<Pressable disabled={isSubmitting || !token} onPress={() => void submit()} style={({ pressed }) => [{ alignItems: "center", backgroundColor: colors.accent, borderRadius: appRadius.control, justifyContent: "center", marginTop: 4, minHeight: 52, opacity: pressed || isSubmitting || !token ? 0.65 : 1 }]}>{isSubmitting ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={{ color: colors.textOnAccent, fontSize: 15, fontWeight: "900" }}>Update password</Text>}</Pressable></>}<Pressable onPress={() => router.replace("/sign-in")} style={({ pressed }) => [{ alignItems: "center", marginTop: 2, minHeight: 42, justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>← Back to sign in</Text></Pressable></View></KeyboardAvoidingView></SafeAreaView>;
}

function PasswordInput({ colors, onChangeText, placeholder, value }: { colors: ReturnType<typeof useAppTheme>; onChangeText: (value: string) => void; placeholder: string; value: string }) {
	return <TextInput autoCapitalize="none" autoComplete="new-password" onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSubtle} secureTextEntry style={{ backgroundColor: colors.input, borderColor: colors.border, borderRadius: appRadius.control, borderWidth: 1, color: colors.text, fontSize: 16, minHeight: 52, paddingHorizontal: 14 }} value={value} />;
}
