import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../database/postgres";
import { playerPushTokens } from "../../database/schema/domain";
import { createId } from "../../lib/ids";
import { logError } from "../../lib/logger";

export const registerPlayerPushToken = async (input: {
	platform: "android" | "ios";
	token: string;
	userId: string;
}) => {
	const now = new Date();
	await db
		.insert(playerPushTokens)
		.values({ id: createId(), ...input, createdAt: now, updatedAt: now })
		.onConflictDoUpdate({
			target: playerPushTokens.token,
			set: { platform: input.platform, updatedAt: now, userId: input.userId },
		});

	return { registered: true };
};

export const unregisterPlayerPushToken = async (input: { token: string; userId: string }) => {
	await db.delete(playerPushTokens).where(and(eq(playerPushTokens.token, input.token), eq(playerPushTokens.userId, input.userId)));
	return { unregistered: true };
};

export const sendPlayerPushNotification = async (input: {
	body: string;
	destination: "results" | "support" | "tickets" | "wallet";
	title: string;
	userId: string;
}) => {
	try {
		const rows = await db.select({ token: playerPushTokens.token }).from(playerPushTokens).where(eq(playerPushTokens.userId, input.userId));
		if (rows.length === 0) return;
		const response = await fetch("https://exp.host/--/api/v2/push/send", {
			body: JSON.stringify(rows.map(({ token }) => ({ body: input.body, channelId: "ob-updates", data: { destination: input.destination }, sound: "default", title: input.title, to: token }))),
			headers: { "content-type": "application/json" },
			method: "POST",
		});
		if (!response.ok) throw new Error(`Expo push request failed (${response.status})`);
		const payload = await response.json() as { data?: Array<{ details?: { error?: string }; status?: string }> };
		const invalidTokens = rows.filter((_, index) => payload.data?.[index]?.details?.error === "DeviceNotRegistered").map(({ token }) => token);
		if (invalidTokens.length) await db.delete(playerPushTokens).where(inArray(playerPushTokens.token, invalidTokens));
	} catch (error) {
		logError("push.delivery_failed", error, { destination: input.destination, userId: input.userId });
	}
};
