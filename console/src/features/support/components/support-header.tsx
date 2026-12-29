import { MessageCircle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SupportChatThreadStatus } from "@/entities/operations/types";
import { useAdminI18n } from "@/app/admin-i18n";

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
	const { t } = useAdminI18n();
	return (
		<section className="support-command-bar ops-card overflow-hidden">
			<div className="flex flex-col gap-3 p-4 xl:flex-row xl:items-center xl:justify-between">
				<div className="flex items-start gap-3">
					<div className="flex size-10 items-center justify-center rounded-sm border border-border bg-secondary text-muted-foreground">
						<MessageCircle className="size-5" />
					</div>
					<div>
						<h1 className="ops-title-sm mt-1">{t("Player chat inbox")}</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("Handle wallet, bet, and account questions in realtime.")}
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
								{t(value === "all" ? "All" : value === "open" ? "Open" : "Closed")}
							</button>
						))}
					</div>
					<span className="support-visible-count">{t("{{count}} visible", { count: visibleCount })}</span>
					<Button aria-label={t("Refresh conversations")} onClick={onRefresh} size="icon" title={t("Refresh conversations")} type="button" variant="outline">
						<RefreshCcw className="size-4" />
					</Button>
				</div>
			</div>
		</section>
	);
}
