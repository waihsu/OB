import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { LanguageProvider } from "@/i18n/language";
import { registerPushNotifications } from "@/lib/push-notifications";
import { AppQueryProvider } from "@/lib/query-provider";
import { startPlayerRealtime } from "@/lib/realtime";
import * as Notifications from "expo-notifications";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const colorScheme = useColorScheme();
	const { data: session, isPending } = authClient.useSession();
	const isAuthenticated = Boolean(session?.session);
	const [splashWaitExpired, setSplashWaitExpired] = useState(false);
	const releaseSplash = !isPending || splashWaitExpired;

	useEffect(() => {
		if (!isPending || splashWaitExpired) return;

		// Never leave users on an unresponsive native splash if the network is slow.
		// The index route continues the secure session check before navigation.
		const fallback = setTimeout(() => setSplashWaitExpired(true), 1_800);
		return () => clearTimeout(fallback);
	}, [isPending, splashWaitExpired]);

	useEffect(() => {
		if (releaseSplash) {
			void SplashScreen.hideAsync();
		}
	}, [releaseSplash]);

	useEffect(() => {
		if (!isAuthenticated) return;
		let disposed = false;
		let pushRetryTimer: ReturnType<typeof setTimeout> | null = null;
		const registerPushToken = async (attempt = 0) => {
			try {
				const result = await registerPushNotifications();
				if (!disposed && result.registered === false && result.reason === "token-request-cancelled" && attempt < 2) {
					pushRetryTimer = setTimeout(() => void registerPushToken(attempt + 1), 1_500);
				}
			} catch {
				// Push registration is best-effort. The next authenticated app launch retries it.
			}
		};
		const pushRegistrationTimer = setTimeout(() => void registerPushToken(), 750);
		const stopRealtime = startPlayerRealtime();
		const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
			const destination = response.notification.request.content.data?.destination;
			if (destination === "results" || destination === "support") router.push(`/(player)/${destination}` as never);
			if (destination === "wallet" || destination === "tickets") router.push(`/(player)/(tabs)/${destination}` as never);
		});
		return () => {
			disposed = true;
			clearTimeout(pushRegistrationTimer);
			if (pushRetryTimer) clearTimeout(pushRetryTimer);
			stopRealtime();
			subscription.remove();
		};
	}, [isAuthenticated]);

	return (
		<AppQueryProvider>
		<LanguageProvider>
		<SafeAreaProvider>
			<ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
				<StatusBar animated style={colorScheme === "dark" ? "light" : "dark"} />
				<Stack screenOptions={{ headerShown: false }}>
					<Stack.Screen name="index" />
					<Stack.Screen name="guest-home" />
					<Stack.Protected guard={!isAuthenticated}>
					<Stack.Screen name="sign-in" />
					<Stack.Screen name="forgot-password" />
					<Stack.Screen name="reset-password" />
					<Stack.Screen name="sign-up" />
					<Stack.Screen name="verify-email" />
					<Stack.Screen name="legal" />
					</Stack.Protected>
					<Stack.Protected guard={isAuthenticated}>
						<Stack.Screen name="(player)" />
					</Stack.Protected>
				</Stack>
			</ThemeProvider>
		</SafeAreaProvider>
		</LanguageProvider>
		</AppQueryProvider>
	);
}
