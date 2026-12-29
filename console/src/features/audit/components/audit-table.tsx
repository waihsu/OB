import { Braces, Loader2, ShieldCheck, UserRound } from "lucide-react";
import type { AuditLog } from "@/entities/operations/types";
import { ActorLink } from "./actor-link";
import { EntityDrilldown } from "./entity-drilldown";
import { MetadataPreview } from "./metadata-preview";
import { formatDateTime } from "../utils/audit-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function AuditTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: AuditLog[];
}) {
	const { t } = useAdminI18n();
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>{t("Loading audit logs")}</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				{t("No audit logs found.")}
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{t("Audit logs")}</h2>
				<div className="text-xs text-muted-foreground">
					{t("{{count}} visible", { count: rows.length })}
				</div>
			</div>
			<div className="overflow-x-auto">
				<table className="table-sticky min-w-[980px] w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-3 py-2 font-medium">{t("Action")}</th>
							<th className="px-3 py-2 font-medium">{t("Actor")}</th>
							<th className="px-3 py-2 font-medium">{t("Entity")}</th>
							<th className="px-3 py-2 font-medium">{t("Created")}</th>
							<th className="px-3 py-2 font-medium">{t("Client")}</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((log) => (
							<tr
								className="border-t border-white/8 align-top transition-colors hover:bg-white/[0.03]"
								key={log.id}
							>
								<td className="px-3 py-4">
									<div className="flex items-center gap-2">
										<div className="flex size-7 items-center justify-center rounded-sm border border-border bg-secondary text-muted-foreground">
											<ShieldCheck className="size-4" />
										</div>
										<span className="font-semibold">{log.action}</span>
									</div>
									<div className="mt-2 max-w-56 truncate text-xs text-muted-foreground">
										{log.id}
									</div>
									<details className="group mt-3">
										<summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm border border-border bg-secondary px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-secondary/80">
											<Braces className="size-3.5" />
										<span>{t("Metadata")}</span>
										</summary>
										<div className="mt-2 max-w-[360px] rounded-sm border border-white/10 bg-black/16 p-2">
											<MetadataPreview metadata={log.metadata} />
										</div>
									</details>
								</td>
								<td className="px-3 py-4">
									<div className="flex items-center gap-2">
										<UserRound className="size-4 text-muted-foreground" />
										<ActorLink userId={log.actorUserId} />
									</div>
								</td>
								<td className="px-3 py-4">
									<div className="font-semibold">{log.entityType}</div>
									<div className="mt-1 max-w-64 truncate text-xs text-muted-foreground">
										{log.entityId}
									</div>
									<div className="mt-2">
										<EntityDrilldown log={log} />
									</div>
								</td>
								<td className="min-w-[150px] px-3 py-4 text-muted-foreground">
									{formatDateTime(log.createdAt)}
								</td>
								<td className="px-3 py-4 text-muted-foreground">
									<div>{log.ipAddress ?? "-"}</div>
									<div className="mt-1 max-w-72 truncate text-xs">
										{log.userAgent ?? "-"}
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}
