import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { playerApiFetch } from "./api";

export type PushDestination = "results" | "support" | "tickets" | "wallet";

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldPlaySound: true,
		shouldSetBadge: false,
		shouldShowBanner: true,
		shouldShowList: true,
	}),
});

const getProjectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

export const registerPushNotifications = async () => {
	if (!Device.isDevice) return { registered: false, reason: "physical-device-required" as const };

	if (Platform.OS === "android") {
		await Notifications.setNotificationChannelAsync("ob-updates", {
			importance: Notifications.AndroidImportance.HIGH,
			name: "OB account updates",
			vibrationPattern: [0, 180, 100, 180],
		});
	}

	const existing = await Notifications.getPermissionsAsync();
	const permission = existing.status === "granted" ? existing : await Notifications.requestPermissionsAsync();
	if (permission.status !== "granted") return { registered: false, reason: "permission-denied" as const };

	const projectId = getProjectId();
	if (!projectId) return { registered: false, reason: "missing-project-id" as const };

	const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
	await playerApiFetch("/player/push-tokens", {
		body: JSON.stringify({ platform: Platform.OS === "ios" ? "ios" : "android", token }),
		method: "POST",
	});
	return { registered: true, token };
};
