import { Search } from "lucide-react";
import type { SupportChatThreadSummary } from "@/entities/operations/types";
import { ThreadRow } from "./thread-row";
import { useAdminI18n } from "@/app/admin-i18n";

export function ConversationList({
	isLoading,
	onSearchChange,
	onSelectThread,
	searchQuery,
	selectedId,
	threads,
}: {
	isLoading: boolean;
	onSearchChange: (value: string) => void;
	onSelectThread: (threadId: string) => void;
	searchQuery: string;
	selectedId: string | null;
	threads: SupportChatThreadSummary[] | undefined;
}) {
	const { t } = useAdminI18n();
	return (
		<section className="support-inbox ops-card flex min-h-0 flex-col overflow-hidden">
			<div className="border-b border-white/10 px-4 py-3">
				<div className="flex items-center justify-between">
					<div className="font-semibold">{t("Conversations")}</div>
					<div className="text-xs text-muted-foreground">
						{t("{{count}} visible", { count: threads?.length ?? 0 })}
					</div>
				</div>
				<label className="support-search-field mt-3">
					<Search className="size-4" />
					<input
						onChange={(event) => onSearchChange(event.target.value)}
						placeholder={t("Search player, subject, message")}
						value={searchQuery}
					/>
				</label>
			</div>
			<div className="support-inbox-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
				{isLoading ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						{t("Loading conversations")}
					</div>
				) : (threads?.length ?? 0) === 0 ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						{t("No support chats found.")}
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
