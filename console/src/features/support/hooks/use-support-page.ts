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
	const [searchQuery, setSearchQuery] = useState("");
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
	const visibleThreads = useMemo(() => {
		const query = searchQuery.trim().toLowerCase();

		if (!query) {
			return threads.data ?? [];
		}

		return (threads.data ?? []).filter((thread) =>
			[thread.playerName, thread.playerEmail, thread.subject, thread.lastMessageBody]
				.filter(Boolean)
				.join(" ")
				.toLowerCase()
				.includes(query),
		);
	}, [searchQuery, threads.data]);
	const selectedId = selectedThreadId ?? visibleThreads[0]?.id ?? null;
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
		onError: (error) => {
			showToast({
				message:
					error instanceof ApiError ? error.message : "Chat could not be closed.",
				title: "Close failed",
				tone: "error",
			});
		},
		onSuccess: async () => {
			showToast({ title: "Chat closed", tone: "success" });
			await queryClient.invalidateQueries({ queryKey: queryKeys.chat() });
		},
	});
	const reopenThread = useMutation({
		mutationFn: operationsApi.reopenSupportThread,
		onError: (error) => {
			showToast({
				message:
					error instanceof ApiError ? error.message : "Chat could not be reopened.",
				title: "Reopen failed",
				tone: "error",
			});
		},
		onSuccess: async () => {
			showToast({ title: "Chat reopened", tone: "success" });
			await queryClient.invalidateQueries({ queryKey: queryKeys.chat() });
		},
	});
	const messages = detail.data?.messages ?? [];
	const open = detail.data?.thread.status === "open";

	useEffect(() => {
		if (!selectedThreadId && visibleThreads[0]) {
			setSelectedThreadId(visibleThreads[0].id);
			return;
		}

		if (
			selectedThreadId &&
			!visibleThreads.some((thread) => thread.id === selectedThreadId)
		) {
			setSelectedThreadId(visibleThreads[0]?.id ?? null);
		}
	}, [selectedThreadId, visibleThreads]);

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
	const reopenSelectedThread = () => {
		if (selectedId) {
			reopenThread.mutate(selectedId);
		}
	};
	const refreshThreads = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.chat(filters) });

	return {
		body,
		bottomRef,
		closeSelectedThread,
		closeThread,
		detail,
		messages,
		open,
		refreshThreads,
		reopenSelectedThread,
		reopenThread,
		selectedId,
		setBody,
		setSearchQuery,
		setSelectedThreadId,
		setStatus,
		status,
		submit,
		sendMessage,
		searchQuery,
		threads,
		visibleThreads,
	};
}
