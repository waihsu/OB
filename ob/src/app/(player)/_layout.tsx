import { Stack } from "expo-router";

export default function PlayerLayout() {
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Screen name="(tabs)" />
			<Stack.Screen name="results" />
			<Stack.Screen name="support" />
			<Stack.Screen name="account-profile" />
			<Stack.Screen name="account-security" />
			<Stack.Screen name="account-devices" />
			<Stack.Screen name="wallet-history" />
		</Stack>
	);
}
