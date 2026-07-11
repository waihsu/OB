import { MessageCircle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SupportChatThreadStatus } from "@/entities/operations/types";

export function SupportHeader({
	onRefresh,
	onStatusChange,
	status,
	visibleCount,
}: {
	onRefresh: () => void;
	onStatusChange: (status: SupportChatThreadStatus | "all") => void;
	status: SupportChatThreadStatus | "all";
	visibleCount: number;
}) {
	return (
		<section className="support-command-bar ops-card overflow-hidden">
			<div className="flex flex-col gap-3 p-4 xl:flex-row xl:items-center xl:justify-between">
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
				<div className="flex flex-wrap items-center gap-2">
					<div className="support-status-tabs" role="tablist">
						{(["open", "closed", "all"] as const).map((value) => (
							<button
								aria-selected={status === value}
								className="support-status-tab"
								key={value}
								onClick={() => onStatusChange(value)}
								role="tab"
								type="button"
							>
								{value === "all" ? "All" : value === "open" ? "Open" : "Closed"}
							</button>
						))}
					</div>
					<span className="support-visible-count">{visibleCount} visible</span>
					<Button onClick={onRefresh} size="icon" title="Refresh conversations" type="button" variant="outline">
						<RefreshCcw className="size-4" />
					</Button>
				</div>
			</div>
		</section>
	);
}
