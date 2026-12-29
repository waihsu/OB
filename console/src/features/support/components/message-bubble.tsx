import type { SupportChatMessage } from "@/entities/operations/types";
import { formatTime } from "../utils/support-formatters";

export function MessageBubble({ message }: { message: SupportChatMessage }) {
	const isAdmin = message.senderKind === "admin";

	return (
		<div className={`support-message flex ${isAdmin ? "justify-end" : "justify-start"}`}>
			<div
				className={[
					"max-w-[78%] rounded-md border px-3 py-2",
					isAdmin
						? "border-emerald-300/20 bg-emerald-300/[0.07] text-foreground"
						: "border-white/10 bg-white/7",
				].join(" ")}
			>
				<div className="whitespace-pre-wrap break-words text-sm font-medium">
					{message.body}
				</div>
				<div
					className={[
						"mt-1 text-[11px]",
						isAdmin ? "text-muted-foreground" : "text-muted-foreground",
					].join(" ")}
				>
					{isAdmin
						? (message.senderName ?? "Admin")
						: (message.senderName ?? "Player")}{" "}
					. {formatTime(message.createdAt)}
				</div>
			</div>
		</div>
	);
}
