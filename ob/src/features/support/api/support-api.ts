import { playerApiFetch } from "@/lib/api";
import type { PlayerSupportChat, SendSupportMessageResult } from "../types/support.types";

export const loadSupportChat = () => playerApiFetch<PlayerSupportChat>("/player/support-chat?limit=100");
export const sendSupportMessage = (body: string) => playerApiFetch<SendSupportMessageResult>("/player/support-chat/messages", { body: JSON.stringify({ body }), method: "POST" });
