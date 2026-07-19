import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { authClient } from "@/lib/auth-client";

export default function IndexScreen() {
	const { data: session, isPending } = authClient.useSession();

	if (isPending) {
		return (
			<View style={styles.loading}>
				<ActivityIndicator color="#19b86b" size="large" />
			</View>
		);
	}

	return <Redirect href={session?.session ? "/(player)/home" : "/sign-in"} />;
}

const styles = StyleSheet.create({
	loading: {
		alignItems: "center",
		backgroundColor: "#07120e",
		flex: 1,
		justifyContent: "center",
	},
});
