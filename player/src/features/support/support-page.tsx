import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { SupportChatMessage } from "@/entities/operations/types";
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
	const { t } = useTranslation();
	const isPlayer = message.senderKind === "player";

	return (
		<div className={`flex ${isPlayer ? "justify-end" : "justify-start"}`}>
			<div
				className={[
					"max-w-[82%] rounded-lg border px-3 py-2 shadow-sm sm:max-w-[68%]",
					isPlayer
						? "border-emerald-300/20 bg-emerald-400 text-slate-950"
						: "border-white/10 bg-white/8 text-foreground",
				].join(" ")}
			>
				<div className="whitespace-pre-wrap break-words text-sm font-medium">
					{message.body}
				</div>
				<div
					className={[
						"mt-1 text-[11px]",
						isPlayer ? "text-slate-900/70" : "text-muted-foreground",
					].join(" ")}
				>
					{isPlayer ? t("support.you") : (message.senderName ?? t("support.support"))} ·{" "}
					{formatTime(message.createdAt)}
				</div>
			</div>
		</div>
	);
};

export function SupportPage() {
	const { t } = useTranslation();
	const [body, setBody] = useState("");
	const bottomRef = useRef<HTMLDivElement | null>(null);
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const chat = useQuery({
		queryFn: operationsApi.getSupportChat,
		queryKey: queryKeys.chat(),
	});
	const sendMessage = useMutation({
		mutationFn: operationsApi.sendSupportMessage,
		onError: (error) => {
			showToast({
				message:
					error instanceof ApiError
						? error.message
						: t("support.sendFailedMessage"),
				title: t("support.sendFailed"),
				tone: "error",
			});
		},
		onSuccess: async () => {
			setBody("");
			await queryClient.invalidateQueries({ queryKey: queryKeys.chat() });
		},
	});
	const messages = chat.data?.messages ?? [];
	const open = chat.data?.thread?.status !== "closed";

	useEffect(() => {
		bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
	}, [messages.length]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const trimmed = body.trim();

		if (!trimmed || sendMessage.isPending || !open) {
			return;
		}

		sendMessage.mutate({ body: trimmed });
	};

	return (
		<div className="space-y-4">
			<section className="surface-header flex items-start gap-3 p-4 sm:p-5">
				<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400 text-slate-950 sm:size-11">
					<MessageCircle className="size-5" />
				</div>
				<div className="min-w-0">
					<div className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-300">
						{t("support.support")}
					</div>
					<h1 className="mt-1 text-xl font-semibold sm:text-2xl">
						{t("support.title")}
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("support.description")}
					</p>
				</div>
			</section>

			<section className="premium-card support-chat-card overflow-hidden">
				<div className="border-b border-white/10 px-4 py-3">
					<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
						<div>
							<div className="font-semibold">{t("support.supportDesk")}</div>
							<div className="text-xs text-muted-foreground">
								{chat.data?.thread ? t("support.open") : t("support.newConversation")}
							</div>
						</div>
						<div className="inline-flex w-fit items-center gap-2 rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
							<ShieldCheck className="size-4" />
							{t("support.operatorMonitored")}
						</div>
					</div>
				</div>

				<div className="support-message-list min-h-[300px] space-y-3 px-3 py-3 sm:min-h-[420px] sm:px-4 sm:py-4">
					{chat.isLoading ? (
						<div className="py-16 text-center text-sm text-muted-foreground">
							{t("support.loading")}
						</div>
					) : messages.length === 0 ? (
						<div className="mx-auto flex max-w-sm flex-col items-center justify-center py-16 text-center">
							<div className="flex size-12 items-center justify-center rounded-lg border border-white/10 bg-white/8">
								<MessageCircle className="size-5 text-emerald-300" />
							</div>
							<div className="mt-3 font-semibold">{t("support.emptyTitle")}</div>
							<p className="mt-1 text-sm text-muted-foreground">
								{t("support.emptyDescription")}
							</p>
						</div>
					) : (
						messages.map((message) => (
							<MessageBubble key={message.id} message={message} />
						))
					)}
					<div ref={bottomRef} />
				</div>

				<form
					className="support-chat-form border-t border-white/10 bg-slate-950/40 p-3"
					onSubmit={submit}
				>
					<div className="flex gap-2">
						<textarea
							className="input-premium min-h-11 flex-1 resize-none py-2"
							disabled={!open || sendMessage.isPending}
							onChange={(event) => setBody(event.target.value)}
							placeholder={t("support.placeholder")}
							rows={1}
							value={body}
						/>
						<Button
							className="h-11 shrink-0 px-3 sm:px-4"
							disabled={!body.trim() || !open || sendMessage.isPending}
							type="submit"
						>
							<Send className="size-4" />
							<span className="hidden sm:inline">{t("support.send")}</span>
						</Button>
					</div>
				</form>
			</section>
		</div>
	);
}
