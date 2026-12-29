import { ShieldCheck } from "lucide-react";
import { useAdminI18n } from "@/app/admin-i18n";

export function SummaryStrip({
	actors,
	entities,
	rows,
}: {
	actors: number;
	entities: number;
	rows: number;
}) {
	const { t } = useAdminI18n();
	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-lg border border-border bg-card p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">{t("Investigation trail")}</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{rows}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							{t("Immutable operator and system events across wallet, bet, draw, settlement, and settings workflows.")}
						</div>
					</div>
					<div className="grid min-w-[230px] grid-cols-2 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Actors")}</div>
							<div className="ops-value mt-1">{actors}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Entities")}</div>
							<div className="ops-value mt-1">{entities}</div>
						</div>
					</div>
				</div>
			</div>
			<div className="rounded-sm border border-emerald-300/20 bg-emerald-300/8 p-4">
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<ShieldCheck className="size-5 text-emerald-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">{t("Forensic audit log")}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{t("Use actor and entity filters to trace a balance move, draw change, or admin action.")}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
