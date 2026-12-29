import type { SupportChatThreadSummary } from "@/entities/operations/types";
import { formatTime } from "../utils/support-formatters";

export function ThreadRow({
	active,
	onClick,
	thread,
}: {
	active: boolean;
	onClick: () => void;
	thread: SupportChatThreadSummary;
}) {
	return (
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
			<div className="flex items-start gap-3">
				<div className="support-thread-avatar">
					{thread.playerName.slice(0, 1).toUpperCase() || "P"}
				</div>
				<div className="min-w-0 flex-1">
					<div className="flex items-start justify-between gap-2">
						<div className="min-w-0">
							<div className="truncate text-sm font-semibold">
								{thread.playerName}
							</div>
							<div className="truncate text-xs text-muted-foreground">
								{thread.subject}
							</div>
						</div>
						<span
							className={[
								"shrink-0 rounded-sm px-2 py-1 text-[11px] font-semibold uppercase",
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
					<div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
						<span className="truncate">{thread.playerEmail}</span>
						<span className="shrink-0 text-muted-foreground">{formatTime(thread.lastMessageAt)}</span>
					</div>
				</div>
			</div>
		</button>
	);
}
