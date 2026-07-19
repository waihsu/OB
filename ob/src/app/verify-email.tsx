import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { sendPlayerVerificationEmail } from "@/lib/player-auth";
import { appRadius, useAppTheme } from "@/theme/tokens";

export default function VerifyEmailScreen() {
	const colors = useAppTheme();
	const params = useLocalSearchParams<{ email?: string; status?: string }>();
	const email = Array.isArray(params.email) ? params.email[0] : params.email;
	const status = Array.isArray(params.status) ? params.status[0] : params.status;
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState(status === "success" ? "Your email is verified. You can now sign in." : null);
	const [isResending, setIsResending] = useState(false);

	const resend = async () => {
		if (!email) {
			setError("Enter your email on the sign-up screen to request a new verification email.");
			return;
		}
		setError(null);
		setIsResending(true);
		try {
			await sendPlayerVerificationEmail(email);
			setNotice("A new verification email has been sent. Check your inbox and spam folder.");
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "Unable to send a verification email.");
		} finally {
			setIsResending(false);
		}
	};

	return <SafeAreaView edges={["top", "bottom"]} style={{ backgroundColor: colors.background, flex: 1 }}><View style={{ flex: 1, justifyContent: "center", padding: 20 }}><View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderWidth: 1, gap: 14, padding: 22 }}><View style={{ alignItems: "center", backgroundColor: colors.accentMuted, borderRadius: 20, height: 56, justifyContent: "center", width: 56 }}><Text style={{ color: colors.accent, fontSize: 24, fontWeight: "900" }}>✉</Text></View><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>EMAIL VERIFICATION</Text><Text style={{ color: colors.text, fontSize: 29, fontWeight: "900", letterSpacing: -0.7 }}>{status === "success" ? "Email verified" : "Check your inbox"}</Text><Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>{status === "success" ? "Your player email is verified. Sign in to start using your account." : `We sent a verification link${email ? ` to ${email}` : ""}. Open it on this device to complete your account setup.`}</Text>{notice ? <View style={{ backgroundColor: colors.accentMuted, borderColor: colors.accent, borderRadius: appRadius.surface, borderWidth: 1, padding: 13 }}><Text style={{ color: colors.accent, fontSize: 13, lineHeight: 19 }}>{notice}</Text></View> : null}{error ? <Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{error}</Text> : null}{status !== "success" ? <Pressable disabled={isResending} onPress={() => void resend()} style={({ pressed }) => [{ alignItems: "center", borderColor: colors.accent, borderRadius: appRadius.control, borderWidth: 1, justifyContent: "center", minHeight: 48, opacity: pressed || isResending ? 0.6 : 1 }]}>{isResending ? <ActivityIndicator color={colors.accent} /> : <Text style={{ color: colors.accent, fontSize: 14, fontWeight: "900" }}>Send verification email again</Text>}</Pressable> : null}<Pressable onPress={() => router.replace("/sign-in")} style={({ pressed }) => [{ alignItems: "center", backgroundColor: colors.accent, borderRadius: appRadius.control, justifyContent: "center", minHeight: 52, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.textOnAccent, fontSize: 15, fontWeight: "900" }}>Go to sign in</Text></Pressable></View></View></SafeAreaView>;
}
