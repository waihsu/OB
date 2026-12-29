import { CheckCircle2, RotateCcw, Send, XCircle } from "lucide-react";
import type { FormEvent, RefObject } from "react";
import { ConfirmActionButton } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type {
	SupportChatMessage,
	SupportChatThread,
} from "@/entities/operations/types";
import { MessageBubble } from "./message-bubble";
import { useAdminI18n } from "@/app/admin-i18n";

const quickReplies = [
	"Thanks for reaching out. We are checking this now.",
	"Please share the ticket number or transaction reference.",
	"Your request has been received and is under review.",
];

export function ChatWindow({
	body,
	bottomRef,
	closeDisabled,
	detailThread,
	isDetailLoading,
	isOpen,
	messages,
	onBodyChange,
	onCloseThread,
	onReopenThread,
	onSubmit,
	reopenDisabled,
	selectedId,
	sendDisabled,
}: {
	body: string;
	bottomRef: RefObject<HTMLDivElement | null>;
	closeDisabled: boolean;
	detailThread: SupportChatThread | undefined;
	isDetailLoading: boolean;
	isOpen: boolean;
	messages: SupportChatMessage[];
	onBodyChange: (value: string) => void;
	onCloseThread: () => void;
	onReopenThread: () => void;
	onSubmit: (event: FormEvent<HTMLFormElement>) => void;
	reopenDisabled: boolean;
	selectedId: string | null;
	sendDisabled: boolean;
}) {
	const { t } = useAdminI18n();
	return (
		<section className={`support-chat-window ops-card flex flex-col overflow-hidden ${selectedId ? "min-h-[300px] sm:min-h-[360px]" : "min-h-[180px] sm:min-h-[220px]"}`}>
			<div className="border-b border-white/10 px-4 py-3">
				{detailThread ? (
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="truncate font-semibold">
								{detailThread.playerName}
							</div>
							<div className="truncate text-xs text-muted-foreground">
								{detailThread.playerEmail} . {detailThread.playerUserId}
							</div>
						</div>
						{isOpen ? (
							<ConfirmActionButton
								confirmLabel={t("Close conversation")}
								description={t("The player will no longer be able to send messages in this thread.")}
								disabled={closeDisabled}
								onConfirm={onCloseThread}
								title={t("Close this conversation?")}
								variant="outline"
							>
								<XCircle className="size-4" />
								{t("Close")}
							</ConfirmActionButton>
						) : (
							<div className="flex items-center gap-2">
								<div className="inline-flex items-center gap-2 rounded-sm bg-white/8 px-3 py-1.5 text-xs text-muted-foreground">
									<CheckCircle2 className="size-4" />
									{t("Closed")}
								</div>
								<Button
									disabled={reopenDisabled}
									onClick={onReopenThread}
									title={t("Reopen this conversation")}
									type="button"
									variant="outline"
								>
									<RotateCcw className="size-4" />
									{t("Reopen")}
								</Button>
							</div>
						)}
					</div>
				) : (
					<div className="font-semibold">{t("Select a conversation")}</div>
				)}
			</div>

			<div className="support-thread-scroll flex-1 space-y-3 overflow-y-auto p-4">
				{!selectedId ? (
					<div className="py-10 text-center text-sm text-muted-foreground sm:py-16">
						{t("Select a support chat from the inbox.")}
					</div>
				) : isDetailLoading ? (
					<div className="py-24 text-center text-sm text-muted-foreground">
						{t("Loading messages")}
					</div>
				) : messages.length === 0 ? (
					<div className="py-24 text-center text-sm text-muted-foreground">
						{t("No messages in this conversation.")}
					</div>
				) : (
					messages.map((message) => (
						<MessageBubble key={message.id} message={message} />
					))
				)}
				<div ref={bottomRef} />
			</div>

			{selectedId ? <form className="support-reply-composer border-t border-white/10 p-3" onSubmit={onSubmit}>
				{selectedId && isOpen ? (
					<div className="mb-2 flex flex-wrap gap-1.5">
						{quickReplies.map((reply) => (
							<button
								className="support-quick-reply"
								key={reply}
								onClick={() => onBodyChange(reply)}
								type="button"
							>
						{t(reply)}
							</button>
						))}
					</div>
				) : null}
				<div className="flex flex-col gap-2 sm:flex-row">
					<textarea
						className="ops-input min-h-10 flex-1 resize-none py-2"
						disabled={!selectedId || !isOpen || sendDisabled}
						onChange={(event) => onBodyChange(event.target.value)}
						placeholder={t(isOpen ? "Reply to player" : "Conversation is closed")}
						rows={1}
						value={body}
					/>
					<Button
						disabled={!selectedId || !body.trim() || !isOpen || sendDisabled}
						className="w-full sm:w-auto"
						type="submit"
					>
						<Send className="size-4" />
						{t("Send")}
					</Button>
				</div>
			</form> : null}
		</section>
	);
}
