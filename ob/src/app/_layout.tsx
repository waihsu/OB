import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { authClient } from "@/lib/auth-client";
import { registerPushNotifications } from "@/lib/push-notifications";
import * as Notifications from "expo-notifications";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const colorScheme = useColorScheme();
	const { data: session, isPending } = authClient.useSession();
	const isAuthenticated = Boolean(session?.session);

	useEffect(() => {
		if (!isPending) {
			void SplashScreen.hideAsync();
		}
	}, [isPending]);

	useEffect(() => {
		if (!isAuthenticated) return;
		void registerPushNotifications().catch(() => undefined);
		const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
			const destination = response.notification.request.content.data?.destination;
			if (destination === "results" || destination === "support") router.push(`/(player)/${destination}` as never);
			if (destination === "wallet" || destination === "tickets") router.push(`/(player)/(tabs)/${destination}` as never);
		});
		return () => subscription.remove();
	}, [isAuthenticated]);

	return (
		<SafeAreaProvider>
			<ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
				<Stack screenOptions={{ headerShown: false }}>
					<Stack.Screen name="index" />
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
	);
}
