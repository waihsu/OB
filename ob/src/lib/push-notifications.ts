import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { playerApiFetch } from "./api";

export type PushDestination = "results" | "support" | "tickets" | "wallet";

type PushRegistrationResult =
	| { registered: false; reason: "physical-device-required" | "permission-denied" | "missing-project-id" | "token-request-cancelled" }
	| { registered: true; token: string };

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldPlaySound: true,
		shouldSetBadge: false,
		shouldShowBanner: true,
		shouldShowList: true,
	}),
});

const getProjectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

const isCancelledRequest = (error: unknown) =>
	error instanceof Error && /fetch request has been canceled|aborted|cancelled/i.test(error.message);

export const registerPushNotifications = async (): Promise<PushRegistrationResult> => {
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

	let token: string;
	try {
		token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
	} catch (error) {
		if (isCancelledRequest(error)) return { registered: false, reason: "token-request-cancelled" };
		throw error;
	}
	await playerApiFetch("/player/push-tokens", {
		body: JSON.stringify({ platform: Platform.OS === "ios" ? "ios" : "android", token }),
		method: "POST",
	});
	return { registered: true, token };
};
