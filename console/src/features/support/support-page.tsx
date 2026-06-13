import { ChatWindow } from "./components/chat-window";
import { ConversationList } from "./components/conversation-list";
import { SupportHeader } from "./components/support-header";
import { useSupportPage } from "./hooks/use-support-page";

export function SupportPage() {
	const support = useSupportPage();

	return (
		<div className="space-y-4">
			<SupportHeader
				onStatusChange={support.setStatus}
				status={support.status}
			/>

			<div className="grid gap-4 xl:grid-cols-[360px_1fr]">
				<ConversationList
					isLoading={support.threads.isLoading}
					onSelectThread={support.setSelectedThreadId}
					selectedId={support.selectedId}
					threads={support.threads.data}
				/>

				<ChatWindow
					body={support.body}
					bottomRef={support.bottomRef}
					closeDisabled={support.closeThread.isPending}
					detailThread={support.detail.data?.thread}
					isDetailLoading={support.detail.isLoading}
					isOpen={support.open}
					messages={support.messages}
					onBodyChange={support.setBody}
					onCloseThread={support.closeSelectedThread}
					onSubmit={support.submit}
					selectedId={support.selectedId}
					sendDisabled={support.sendMessage.isPending}
				/>
			</div>
		</div>
	);
}
