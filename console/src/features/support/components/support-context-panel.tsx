import { Link } from "@tanstack/react-router";
import { ExternalLink, Hash, Mail, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SupportChatThread } from "@/entities/operations/types";
import { useAdminI18n } from "@/app/admin-i18n";
import { formatTime } from "../utils/support-formatters";

export function SupportContextPanel({
	isLoading,
	thread,
}: {
	isLoading: boolean;
	thread: SupportChatThread | undefined;
}) {
	const { t } = useAdminI18n();
	return (
		<aside className="support-context ops-card hidden min-h-0 flex-col overflow-hidden 2xl:flex">
			<div className="border-b border-white/10 px-4 py-3">
				<div className="ops-eyebrow">{t("Conversation context")}</div>
				<div className="mt-1 font-semibold">{t("Player details")}</div>
			</div>

			{isLoading ? (
				<div className="p-4 text-sm text-muted-foreground">{t("Loading details")}</div>
			) : !thread ? (
				<div className="p-4 text-sm text-muted-foreground">
					Choose a conversation to inspect its player context.
				</div>
			) : (
				<div className="min-h-0 space-y-5 overflow-y-auto p-4">
					<div className="flex items-center gap-3">
						<div className="support-context-avatar">
							{thread.playerName.slice(0, 1).toUpperCase() || "P"}
						</div>
						<div className="min-w-0">
							<div className="truncate font-semibold">{thread.playerName}</div>
							<div className="truncate text-xs text-muted-foreground">
								{thread.playerEmail}
							</div>
						</div>
					</div>

					<dl className="support-context-list">
						<div>
						<dt><MessageSquareText className="size-4" /> {t("Subject")}</dt>
							<dd>{thread.subject}</dd>
						</div>
						<div>
						<dt><Mail className="size-4" /> {t("Email")}</dt>
							<dd className="break-all">{thread.playerEmail}</dd>
						</div>
						<div>
						<dt><Hash className="size-4" /> {t("Player ID")}</dt>
							<dd className="break-all font-mono text-xs">{thread.playerUserId}</dd>
						</div>
						<div>
						<dt>{t("Opened")}</dt>
							<dd>{formatTime(thread.createdAt)}</dd>
						</div>
					</dl>

					<Button asChild className="w-full" size="sm" variant="outline">
						<Link params={{ userId: thread.playerUserId }} to="/users/$userId">
							Open player profile
							<ExternalLink className="size-4" />
						</Link>
					</Button>
				</div>
			)}
		</aside>
	);
}
