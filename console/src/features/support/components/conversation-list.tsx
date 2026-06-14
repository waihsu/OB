import type { SupportChatThreadSummary } from "@/entities/operations/types";
import { ThreadRow } from "./thread-row";

export function ConversationList({
	isLoading,
	onSelectThread,
	selectedId,
	threads,
}: {
	isLoading: boolean;
	onSelectThread: (threadId: string) => void;
	selectedId: string | null;
	threads: SupportChatThreadSummary[] | undefined;
}) {
	return (
		<section className="ops-card overflow-hidden">
			<div className="border-b border-white/10 px-4 py-3">
				<div className="flex items-center justify-between">
					<div className="font-semibold">Conversations</div>
					<div className="text-xs text-muted-foreground">
						{threads?.length ?? 0} visible
					</div>
				</div>
			</div>
			<div className="max-h-[360px] space-y-2 overflow-y-auto p-3 md:max-h-[680px]">
				{isLoading ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						Loading conversations
					</div>
				) : (threads?.length ?? 0) === 0 ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						No support chats found.
					</div>
				) : (
					threads?.map((thread) => (
						<ThreadRow
							active={thread.id === selectedId}
							key={thread.id}
							onClick={() => onSelectThread(thread.id)}
							thread={thread}
						/>
					))
				)}
			</div>
		</section>
	);
}
