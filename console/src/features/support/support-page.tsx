import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MessageCircle, Send, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	SupportChatMessage,
	SupportChatThreadSummary,
	SupportChatThreadStatus,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

const formatTime = (value: string) =>
	new Intl.DateTimeFormat("en-US", {
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		month: "short",
	}).format(new Date(value));

const MessageBubble = ({ message }: { message: SupportChatMessage }) => {
	const isAdmin = message.senderKind === "admin";

	return (
		<div className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
			<div
				className={[
					"max-w-[78%] rounded-md border px-3 py-2",
					isAdmin
						? "border-primary/20 bg-primary text-primary-foreground"
						: "border-white/10 bg-white/7",
				].join(" ")}
			>
				<div className="whitespace-pre-wrap break-words text-sm font-medium">
					{message.body}
				</div>
				<div
					className={[
						"mt-1 text-[11px]",
						isAdmin ? "text-white/72" : "text-muted-foreground",
					].join(" ")}
				>
					{isAdmin ? (message.senderName ?? "Admin") : (message.senderName ?? "Player")} ·{" "}
					{formatTime(message.createdAt)}
				</div>
			</div>
		</div>
	);
};

const ThreadRow = ({
	active,
	onClick,
	thread,
}: {
	active: boolean;
	onClick: () => void;
	thread: SupportChatThreadSummary;
}) => (
	<button
		className={[
			"w-full rounded-sm border px-3 py-3 text-left transition-colors",
			active
				? "border-primary/70 bg-primary/16"
				: "border-white/10 bg-white/5 hover:bg-white/8",
		].join(" ")}
		onClick={onClick}
		type="button"
	>
		<div className="flex items-start justify-between gap-3">
			<div className="min-w-0">
				<div className="truncate text-sm font-semibold">{thread.playerName}</div>
				<div className="truncate text-xs text-muted-foreground">
					{thread.playerEmail}
				</div>
			</div>
			<span
				className={[
					"rounded-sm px-2 py-1 text-[11px] font-semibold uppercase",
					thread.status === "open"
						? "bg-emerald-300/12 text-emerald-200"
						: "bg-white/8 text-muted-foreground",
				].join(" ")}
			>
				{thread.status}
			</span>
		</div>
		<div className="mt-2 truncate text-sm text-muted-foreground">
			{thread.lastMessageBody ?? "No messages yet"}
		</div>
		<div className="mt-2 text-xs text-sky-200">{formatTime(thread.lastMessageAt)}</div>
	</button>
);

export function SupportPage() {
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
		queryKey: selectedId ? queryKeys.chat({ threadId: selectedId }) : ["support-chat", "none"],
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

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex items-center justify-between gap-3 border-b border-white/10 p-4">
					<div className="flex items-start gap-3">
						<div className="flex size-10 items-center justify-center rounded-sm border border-sky-300/20 bg-sky-300/10 text-sky-200">
							<MessageCircle className="size-5" />
						</div>
						<div>
							<div className="ops-eyebrow">Support desk</div>
							<h1 className="ops-title-sm mt-1">Player chat inbox</h1>
							<p className="mt-1 text-sm text-muted-foreground">
								Handle wallet, bet, and account questions in realtime.
							</p>
						</div>
					</div>
					<select
						className="ops-input w-36"
						onChange={(event) =>
							setStatus(event.target.value as SupportChatThreadStatus | "all")
						}
						value={status}
					>
						<option value="open">Open</option>
						<option value="closed">Closed</option>
						<option value="all">All</option>
					</select>
				</div>
			</section>

			<div className="grid gap-4 xl:grid-cols-[360px_1fr]">
				<section className="ops-card overflow-hidden">
					<div className="border-b border-white/10 px-4 py-3">
						<div className="flex items-center justify-between">
							<div className="font-semibold">Conversations</div>
							<div className="text-xs text-muted-foreground">
								{threads.data?.length ?? 0} visible
							</div>
						</div>
					</div>
					<div className="max-h-[680px] space-y-2 overflow-y-auto p-3">
						{threads.isLoading ? (
							<div className="py-12 text-center text-sm text-muted-foreground">
								Loading conversations
							</div>
						) : (threads.data?.length ?? 0) === 0 ? (
							<div className="py-12 text-center text-sm text-muted-foreground">
								No support chats found.
							</div>
						) : (
							threads.data?.map((thread) => (
								<ThreadRow
									active={thread.id === selectedId}
									key={thread.id}
									onClick={() => setSelectedThreadId(thread.id)}
									thread={thread}
								/>
							))
						)}
					</div>
				</section>

				<section className="ops-card flex min-h-[680px] flex-col overflow-hidden">
					<div className="border-b border-white/10 px-4 py-3">
						{detail.data ? (
							<div className="flex items-center justify-between gap-3">
								<div className="min-w-0">
									<div className="truncate font-semibold">
										{detail.data.thread.playerName}
									</div>
									<div className="truncate text-xs text-muted-foreground">
										{detail.data.thread.playerEmail} · {detail.data.thread.playerUserId}
									</div>
								</div>
								{open ? (
									<Button
										disabled={closeThread.isPending}
										onClick={() => selectedId && closeThread.mutate(selectedId)}
										variant="outline"
									>
										<XCircle className="size-4" />
										Close
									</Button>
								) : (
									<div className="inline-flex items-center gap-2 rounded-sm bg-white/8 px-3 py-1.5 text-xs text-muted-foreground">
										<CheckCircle2 className="size-4" />
										Closed
									</div>
								)}
							</div>
						) : (
							<div className="font-semibold">Select a conversation</div>
						)}
					</div>

					<div className="flex-1 space-y-3 overflow-y-auto p-4">
						{!selectedId ? (
							<div className="py-24 text-center text-sm text-muted-foreground">
								Select a support chat from the inbox.
							</div>
						) : detail.isLoading ? (
							<div className="py-24 text-center text-sm text-muted-foreground">
								Loading messages
							</div>
						) : messages.length === 0 ? (
							<div className="py-24 text-center text-sm text-muted-foreground">
								No messages in this conversation.
							</div>
						) : (
							messages.map((message) => (
								<MessageBubble key={message.id} message={message} />
							))
						)}
						<div ref={bottomRef} />
					</div>

					<form className="border-t border-white/10 p-3" onSubmit={submit}>
						<div className="flex gap-2">
							<textarea
								className="ops-input min-h-10 flex-1 resize-none py-2"
								disabled={!selectedId || !open || sendMessage.isPending}
								onChange={(event) => setBody(event.target.value)}
								placeholder={open ? "Reply to player" : "Conversation is closed"}
								rows={1}
								value={body}
							/>
							<Button
								disabled={!selectedId || !body.trim() || !open || sendMessage.isPending}
								type="submit"
							>
								<Send className="size-4" />
								Send
							</Button>
						</div>
					</form>
				</section>
			</div>
		</div>
	);
}
