import { ChatWindow } from "./components/chat-window";
import { ConversationList } from "./components/conversation-list";
import { SupportContextPanel } from "./components/support-context-panel";
import { SupportHeader } from "./components/support-header";
import { useSupportPage } from "./hooks/use-support-page";

export function SupportPage() {
	const support = useSupportPage();

	return (
		<div className="support-workspace-page">
			<SupportHeader
				onRefresh={() => void support.refreshThreads()}
				onStatusChange={support.setStatus}
				status={support.status}
				visibleCount={support.visibleThreads.length}
			/>

			<div className="support-workspace-grid">
				<ConversationList
					isLoading={support.threads.isLoading}
					onSearchChange={support.setSearchQuery}
					onSelectThread={support.setSelectedThreadId}
					searchQuery={support.searchQuery}
					selectedId={support.selectedId}
					threads={support.visibleThreads}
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
					onReopenThread={support.reopenSelectedThread}
					onSubmit={support.submit}
					selectedId={support.selectedId}
					sendDisabled={support.sendMessage.isPending}
					reopenDisabled={support.reopenThread.isPending}
				/>

				<SupportContextPanel
					isLoading={support.detail.isLoading}
					thread={support.detail.data?.thread}
				/>
			</div>
		</div>
	);
}
