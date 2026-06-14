import { CheckCircle2, Send, XCircle } from "lucide-react";
import type { FormEvent, RefObject } from "react";
import { Button } from "@/components/ui/button";
import type {
	SupportChatMessage,
	SupportChatThread,
} from "@/entities/operations/types";
import { MessageBubble } from "./message-bubble";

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
	onSubmit,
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
	onSubmit: (event: FormEvent<HTMLFormElement>) => void;
	selectedId: string | null;
	sendDisabled: boolean;
}) {
	return (
		<section className="ops-card flex min-h-[460px] flex-col overflow-hidden md:min-h-[680px]">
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
							<Button
								disabled={closeDisabled}
								onClick={onCloseThread}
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
				) : isDetailLoading ? (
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

			<form className="border-t border-white/10 p-3" onSubmit={onSubmit}>
				<div className="flex flex-col gap-2 sm:flex-row">
					<textarea
						className="ops-input min-h-10 flex-1 resize-none py-2"
						disabled={!selectedId || !isOpen || sendDisabled}
						onChange={(event) => onBodyChange(event.target.value)}
						placeholder={isOpen ? "Reply to player" : "Conversation is closed"}
						rows={1}
						value={body}
					/>
					<Button
						disabled={!selectedId || !body.trim() || !isOpen || sendDisabled}
						className="w-full sm:w-auto"
						type="submit"
					>
						<Send className="size-4" />
						Send
					</Button>
				</div>
			</form>
		</section>
	);
}
