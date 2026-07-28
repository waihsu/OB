import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signUpPlayerWithEmail } from "@/lib/player-auth";
import { useMountedRef } from "@/lib/use-mounted-ref";
import { appRadius, useAppTheme } from "@/theme/tokens";

export default function SignUpScreen() {
	const colors = useAppTheme();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [confirmAge, setConfirmAge] = useState(false);
	const [acceptTerms, setAcceptTerms] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const mountedRef = useMountedRef();

	const submit = async () => {
		const normalizedName = name.trim();
		const normalizedEmail = email.trim().toLowerCase();
		if (normalizedName.length < 2) return setError("Enter your name using at least 2 characters.");
		if (!normalizedEmail) return setError("Enter your email address.");
		if (password.length < 8) return setError("Your password must be at least 8 characters.");
		if (password !== confirmation) return setError("The password and confirmation do not match.");
		if (!confirmAge || !acceptTerms) return setError("Confirm your age and accept the Terms and Privacy Policy to continue.");

		setError(null);
		setIsSubmitting(true);
		try {
			await signUpPlayerWithEmail({ email: normalizedEmail, name: normalizedName, password });
			router.replace({ pathname: "/verify-email", params: { email: normalizedEmail } });
		} catch (caught) {
			if (mountedRef.current) setError(caught instanceof Error ? caught.message : "Unable to create your player account.");
		} finally {
			if (mountedRef.current) setIsSubmitting(false);
		}
	};

	return <SafeAreaView edges={["top", "bottom"]} style={{ backgroundColor: colors.background, flex: 1 }}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}><View style={{ flex: 1, justifyContent: "center", padding: 20 }}><View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderWidth: 1, gap: 11, padding: 22 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>PLAYER REGISTRATION</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "900", letterSpacing: -0.7 }}>Create your account</Text><Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>Set up an OB player account. Verify your email before you can sign in and use your wallet.</Text><Field colors={colors} label="YOUR NAME" onChangeText={setName} placeholder="Your name" value={name} /><Field colors={colors} label="EMAIL ADDRESS" onChangeText={setEmail} placeholder="you@example.com" value={email} email /><Field colors={colors} label="PASSWORD" onChangeText={setPassword} placeholder="At least 8 characters" value={password} secure /><Field colors={colors} label="CONFIRM PASSWORD" onChangeText={setConfirmation} placeholder="Type it again" value={confirmation} secure /><Consent colors={colors} checked={confirmAge} label="I confirm that I meet the minimum age required to use this service." onPress={() => setConfirmAge((current) => !current)} /><Consent colors={colors} checked={acceptTerms} label="I accept the Terms of Service and Privacy Policy." onPress={() => setAcceptTerms((current) => !current)} /><View style={{ flexDirection: "row", gap: 14 }}><Pressable onPress={() => router.push({ pathname: "/legal", params: { kind: "terms" } })}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "800" }}>Read Terms</Text></Pressable><Pressable onPress={() => router.push({ pathname: "/legal", params: { kind: "privacy" } })}><Text style={{ color: colors.accent, fontSize: 12, fontWeight: "800" }}>Read Privacy Policy</Text></Pressable></View>{error ? <Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{error}</Text> : null}<Pressable disabled={isSubmitting} onPress={() => void submit()} style={({ pressed }) => [{ alignItems: "center", backgroundColor: colors.accent, borderRadius: appRadius.control, justifyContent: "center", marginTop: 4, minHeight: 52, opacity: pressed || isSubmitting ? 0.65 : 1 }]}>{isSubmitting ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={{ color: colors.textOnAccent, fontSize: 15, fontWeight: "900" }}>Create account</Text>}</Pressable><Pressable onPress={() => router.replace("/sign-in")} style={({ pressed }) => [{ alignItems: "center", minHeight: 40, justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>Already have an account? Sign in</Text></Pressable></View></View></KeyboardAvoidingView></SafeAreaView>;
}

function Field({ colors, email = false, label, onChangeText, placeholder, secure = false, value }: { colors: ReturnType<typeof useAppTheme>; email?: boolean; label: string; onChangeText: (value: string) => void; placeholder: string; secure?: boolean; value: string }) {
	return <View style={{ gap: 7 }}><Text style={{ color: colors.mutedStrong, fontSize: 12, fontWeight: "800", marginTop: 3 }}>{label}</Text><TextInput autoCapitalize="none" autoComplete={email ? "email" : secure ? "new-password" : "name"} keyboardType={email ? "email-address" : "default"} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSubtle} secureTextEntry={secure} style={{ backgroundColor: colors.input, borderColor: colors.border, borderRadius: appRadius.control, borderWidth: 1, color: colors.text, fontSize: 15, minHeight: 50, paddingHorizontal: 13 }} value={value} /></View>;
}

function Consent({ checked, colors, label, onPress }: { checked: boolean; colors: ReturnType<typeof useAppTheme>; label: string; onPress: () => void }) {
	return <Pressable onPress={onPress} style={({ pressed }) => [{ alignItems: "flex-start", flexDirection: "row", gap: 10, marginTop: 3, opacity: pressed ? 0.7 : 1 }]}><View style={{ alignItems: "center", backgroundColor: checked ? colors.accent : colors.input, borderColor: checked ? colors.accent : colors.borderStrong, borderRadius: 6, borderWidth: 1, height: 20, justifyContent: "center", marginTop: 1, width: 20 }}><Text style={{ color: colors.textOnAccent, fontSize: 12, fontWeight: "900" }}>{checked ? "✓" : ""}</Text></View><Text style={{ color: colors.muted, flex: 1, fontSize: 12, lineHeight: 18 }}>{label}</Text></Pressable>;
}
