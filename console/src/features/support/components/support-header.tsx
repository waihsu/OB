import { MessageCircle } from "lucide-react";
import type { SupportChatThreadStatus } from "@/entities/operations/types";

export function SupportHeader({
	onStatusChange,
	status,
}: {
	onStatusChange: (status: SupportChatThreadStatus | "all") => void;
	status: SupportChatThreadStatus | "all";
}) {
	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 p-4">
				<div className="flex items-start gap-3">
					<div className="flex size-10 items-center justify-center rounded-sm border border-sky-300/20 bg-sky-300/10 text-sky-200">
						<MessageCircle className="size-5" />
					</div>
					<div>
						<div className="ops-eyebrow">Support desk</div>
						<h1 className="ops-title-sm mt-1">Player chat inbox</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							Handle wallet, bet, and account questions in realtime.
						</p>
					</div>
				</div>
				<select
					className="ops-input w-36"
					onChange={(event) =>
						onStatusChange(event.target.value as SupportChatThreadStatus | "all")
					}
					value={status}
				>
					<option value="open">Open</option>
					<option value="closed">Closed</option>
					<option value="all">All</option>
				</select>
			</div>
		</section>
	);
}
