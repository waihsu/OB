import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { SupportChatThreadStatus } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

export function useSupportPage() {
	const [status, setStatus] = useState<SupportChatThreadStatus | "all">("open");
	const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
	const [body, setBody] = useState("");
	const bottomRef = useRef<HTMLDivElement | null>(null);
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const filters = useMemo(
		() => ({ status: status === "all" ? undefined : status }),
		[status],
	);
	const threads = useQuery({
		queryFn: () => operationsApi.listSupportThreads(filters),
		queryKey: queryKeys.chat(filters),
	});
	const selectedId = selectedThreadId ?? threads.data?.[0]?.id ?? null;
	const detail = useQuery({
		enabled: Boolean(selectedId),
		queryFn: () => operationsApi.getSupportThread(selectedId ?? ""),
		queryKey: selectedId
			? queryKeys.chat({ threadId: selectedId })
			: ["support-chat", "none"],
	});
	const sendMessage = useMutation({
		mutationFn: operationsApi.sendSupportMessage,
		onError: (error) => {
			showToast({
				message:
					error instanceof ApiError
						? error.message
						: "Message could not be sent.",
				title: "Send failed",
				tone: "error",
			});
		},
		onSuccess: async (_result, input) => {
			setBody("");
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.chat(filters) }),
				queryClient.invalidateQueries({
					queryKey: queryKeys.chat({ threadId: input.threadId }),
				}),
			]);
		},
	});
	const closeThread = useMutation({
		mutationFn: operationsApi.closeSupportThread,
		onSuccess: async () => {
			showToast({ title: "Chat closed", tone: "success" });
			await queryClient.invalidateQueries({ queryKey: queryKeys.chat() });
		},
	});
	const messages = detail.data?.messages ?? [];
	const open = detail.data?.thread.status === "open";

	useEffect(() => {
		if (!selectedThreadId && threads.data?.[0]) {
			setSelectedThreadId(threads.data[0].id);
		}
	}, [selectedThreadId, threads.data]);

	useEffect(() => {
		bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
	}, [messages.length, selectedId]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (!selectedId || !body.trim() || sendMessage.isPending || !open) {
			return;
		}

		sendMessage.mutate({ body: body.trim(), threadId: selectedId });
	};

	const closeSelectedThread = () => {
		if (selectedId) {
			closeThread.mutate(selectedId);
		}
	};

	return {
		body,
		bottomRef,
		closeSelectedThread,
		closeThread,
		detail,
		messages,
		open,
		selectedId,
		setBody,
		setSelectedThreadId,
		setStatus,
		status,
		submit,
		sendMessage,
		threads,
	};
}
