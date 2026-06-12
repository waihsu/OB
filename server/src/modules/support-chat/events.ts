import { createId } from "../../lib/ids";
import { publishRealtimeEvent } from "../realtime/runtime";

export const publishSupportChatEvent = (input: {
	playerUserId: string;
	threadId: string;
}) => {
	const event = {
		at: new Date().toISOString(),
		id: createId(),
		resources: ["chat"] as const,
		threadId: input.threadId,
	};

	publishRealtimeEvent({
		audience: "player",
		event,
		eventName: "player-event",
		userId: input.playerUserId,
	});

	publishRealtimeEvent({
		audience: "admin",
		event: {
			...event,
			action: "support_chat.message",
			entityId: input.threadId,
			entityType: "support_chat_thread",
		},
		eventName: "admin-event",
	});
};
