import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, Loader2, MessageCircle, Paperclip, Send, ShieldCheck } from "lucide-react";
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
		<motion.div
			animate={{ opacity: 1, y: 0 }}
			className={`support-message-row ${isPlayer ? "support-message-player" : "support-message-admin"}`}
			exit={{ opacity: 0 }}
			initial={{ opacity: 0, y: 10 }}
			role="group"
			transition={{ duration: 0.2, ease: "easeOut" }}
		>
			<div className="support-message-bubble">
				<div className="support-message-author">
					{isPlayer ? t("support.you") : (message.senderName ?? t("support.supportDesk"))}
				</div>
				<div className="support-message-body">{message.body}</div>
				<div className="support-message-meta">
					<span>{formatTime(message.createdAt)}</span>
					{isPlayer ? <CheckCheck className="size-3.5" aria-hidden="true" /> : null}
				</div>
			</div>
		</motion.div>
	);
};

export function SupportPage() {
	const { t } = useTranslation();
	const [body, setBody] = useState("");
	const shouldReduceMotion = useReducedMotion();
	const messagesContainerRef = useRef<HTMLDivElement | null>(null);
	const liveRegionRef = useRef<HTMLDivElement | null>(null);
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
	const messages = useMemo(() => chat.data?.messages ?? [], [chat.data?.messages]);
	const open = chat.data?.thread?.status !== "closed";
	const quickReplies = useMemo(
		() => [
			t("support.quick.deposit"),
			t("support.quick.withdraw"),
			t("support.quick.betTicket"),
			t("support.quick.account"),
		],
		[t],
	);

	useEffect(() => {
		const container = messagesContainerRef.current;

		if (!container) {
			return;
		}

		container.scrollTo({
			behavior: shouldReduceMotion ? "auto" : "smooth",
			top: container.scrollHeight,
		});
	}, [messages.length, shouldReduceMotion]);

	useEffect(() => {
		const lastMessage = messages[messages.length - 1];

		if (!liveRegionRef.current || !lastMessage) {
			return;
		}

		liveRegionRef.current.textContent = `${lastMessage.senderName ?? t("support.supportDesk")}: ${lastMessage.body}`;
	}, [messages, t]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const trimmed = body.trim();

		if (!trimmed || sendMessage.isPending || !open) {
			return;
		}

		sendMessage.mutate({ body: trimmed });
	};

	return (
		<div className="operations-page support-workspace space-y-4 sm:space-y-5">
			<section className="surface-header support-hero">
				<div className="support-hero-icon">
					<MessageCircle className="size-5" />
				</div>
				<div className="min-w-0">
					<div className="section-eyebrow">
						{t("support.support")}
					</div>
					<h1 className="mt-1 text-xl font-semibold sm:text-2xl">
						{t("support.title")}
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("support.description")}
					</p>
				</div>
				<div className="support-hero-status">
					<ShieldCheck className="size-4" />
					<span>{t("support.operatorMonitored")}</span>
				</div>
			</section>

			<section className="support-messenger-shell">
				<header className="support-chat-header">
					<div className="flex min-w-0 items-center gap-3">
						<div className="support-avatar">
							<span>SD</span>
							<span className={`support-avatar-dot ${open ? "support-avatar-dot-open" : "support-avatar-dot-closed"}`} />
						</div>
						<div>
							<div className="font-semibold">{t("support.supportDesk")}</div>
							<div className="text-xs text-muted-foreground">
								{chat.data?.thread ? t("support.responseNote") : t("support.newConversation")}
							</div>
						</div>
					</div>
					<div className={`support-status-chip ${open ? "support-status-open" : "support-status-closed"}`}>
						{open ? t("support.open") : t("support.closed")}
					</div>
				</header>

				<div
					aria-label={t("support.messageThread")}
					className="support-message-list"
					ref={messagesContainerRef}
				>
					{chat.isLoading ? (
						<div className="support-chat-state">
							<Loader2 className="size-4 animate-spin" />
							<span>{t("support.loading")}</span>
						</div>
					) : messages.length === 0 ? (
						<div className="support-empty-state">
							<div className="support-empty-icon">
								<MessageCircle className="size-5" />
							</div>
							<div className="mt-3 font-semibold">{t("support.emptyTitle")}</div>
							<p className="mt-1 text-sm text-muted-foreground">
								{t("support.emptyDescription")}
							</p>
						</div>
					) : (
						<AnimatePresence initial={false}>
							{messages.map((message) => (
								<MessageBubble key={message.id} message={message} />
							))}
						</AnimatePresence>
					)}
				</div>

				<form
					aria-label={t("support.replyComposer")}
					className="support-chat-form"
					onSubmit={submit}
				>
					<div className="support-composer-box">
						<textarea
							aria-label={t("support.placeholder")}
							className="support-composer-input"
							disabled={!open || sendMessage.isPending}
							id="support-editor"
							onChange={(event) => setBody(event.target.value)}
							placeholder={t("support.placeholder")}
							rows={2}
							value={body}
						/>
						<div className="support-quick-replies">
							{quickReplies.map((reply) => (
								<button
									className="support-quick-reply"
									disabled={!open || sendMessage.isPending}
									key={reply}
									onClick={() => setBody(reply)}
									type="button"
								>
									{reply}
								</button>
							))}
						</div>
						<div className="support-composer-actions">
							<Button
								aria-label={t("support.attachProof")}
								className="support-icon-button"
								disabled={!open || sendMessage.isPending}
								title={t("support.attachProof")}
								type="button"
								variant="ghost"
							>
								<Paperclip className="size-4" />
							</Button>
							<Button
								aria-label={t("support.send")}
								className="support-send-button"
								disabled={!body.trim() || !open || sendMessage.isPending}
								type="submit"
							>
								{sendMessage.isPending ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Send className="size-4" />
								)}
							</Button>
						</div>
					</div>
				</form>
			</section>
			<div
				aria-atomic="true"
				aria-live="polite"
				className="sr-only"
				ref={liveRegionRef}
			/>
		</div>
	);
}
