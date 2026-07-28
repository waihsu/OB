import { Redirect, type Href } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { authClient } from "@/lib/auth-client";

export default function IndexScreen() {
	const { data: session, isPending } = authClient.useSession();

	if (isPending) {
		return (
			<View style={styles.loading}>
				<Text style={styles.brand}>OB</Text>
				<ActivityIndicator color="#19b86b" size="large" />
				<Text style={styles.loadingLabel}>Checking your account securely…</Text>
			</View>
		);
	}

	return <Redirect href={(session?.session ? "/(player)/(tabs)/home" : "/guest-home") as Href} />;
}

const styles = StyleSheet.create({
	loading: {
		alignItems: "center",
		backgroundColor: "#07120e",
		flex: 1,
		gap: 16,
		justifyContent: "center",
	},
	brand: {
		color: "#20D875",
		fontSize: 30,
		fontWeight: "900",
		letterSpacing: 2,
		marginBottom: 8,
	},
	loadingLabel: {
		color: "#9CB0A8",
		fontSize: 13,
		fontWeight: "700",
	},
});
