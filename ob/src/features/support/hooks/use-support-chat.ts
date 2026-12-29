import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { usePlayerRealtimeResources } from "@/lib/use-player-realtime";
import { loadSupportChat, sendSupportMessage } from "../api/support-api";
import type { PlayerSupportChat } from "../types/support.types";

export const supportQueryKeys = { chat: ["support", "chat"] as const };

const signOutIfUnauthorized = async (error: unknown) => {
	if (error instanceof ApiError && error.status === 401) await authClient.signOut();
	throw error;
};

export const useSupportChatQuery = () => useQuery({
	queryFn: async () => {
		try {
			return await loadSupportChat();
		} catch (error) {
			return signOutIfUnauthorized(error);
		}
	},
	queryKey: supportQueryKeys.chat,
	retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
});

export const useSupportRealtime = () => {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		void queryClient.invalidateQueries({ queryKey: supportQueryKeys.chat });
	}, [queryClient]);
	usePlayerRealtimeResources(["chat"], refresh);
};

export const useSendSupportMessageMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (body: string) => {
			try {
				return await sendSupportMessage(body);
			} catch (error) {
				return signOutIfUnauthorized(error);
			}
		},
		onSuccess: (result) => {
			queryClient.setQueryData<PlayerSupportChat>(supportQueryKeys.chat, (current) => ({
				messages: [...(current?.messages ?? []), result.message],
				thread: result.thread,
			}));
		},
	});
};
