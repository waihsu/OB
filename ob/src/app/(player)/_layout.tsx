import { Stack } from "expo-router";

export default function PlayerLayout() {
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Screen name="(tabs)" />
			<Stack.Screen name="results" />
			<Stack.Screen name="support" />
		</Stack>
	);
}
