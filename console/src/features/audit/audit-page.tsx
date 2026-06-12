import {
	Braces,
	Download,
	ExternalLink,
	type LucideIcon,
	Loader2,
	RefreshCcw,
	Search,
	ShieldCheck,
	UserRound,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type { AuditFilters, AuditLog } from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { downloadCsv } from "@/shared/export/csv";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

const formatMetadata = (metadata: unknown) => {
	if (!metadata) {
		return "-";
	}

	try {
		return JSON.stringify(metadata);
	} catch {
		return String(metadata);
	}
};

const metadataRecord = (metadata: unknown) =>
	metadata && typeof metadata === "object" && !Array.isArray(metadata)
		? (metadata as Record<string, unknown>)
		: {};

const metadataString = (metadata: unknown, key: string) => {
	const value = metadataRecord(metadata)[key];
	return typeof value === "string" ? value : undefined;
};

const walletRequestStatusFromAction = (action: string) => {
	if (action.endsWith(".approve")) {
		return "approved" as const;
	}

	if (action.endsWith(".reject")) {
		return "rejected" as const;
	}

	if (action.endsWith(".cancel")) {
		return "cancelled" as const;
	}

	if (action.endsWith(".create")) {
		return "pending" as const;
	}

	return undefined;
};

function AuditMetricCard({
	detail,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	icon: LucideIcon;
	label: string;
	tone?: "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		neutral: "border-white/10 bg-white/5 text-sky-100",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		neutral: "border-white/10 bg-white/7 text-sky-200",
		success: "border-emerald-300/25 bg-emerald-300/12 text-emerald-200",
		warning: "border-amber-300/25 bg-amber-300/14 text-amber-200",
	}[tone];

	return (
		<div
			className={`rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="truncate text-xs text-muted-foreground">{label}</div>
					<div className="ops-value font-semibold">{value}</div>
					{detail ? (
						<div className="truncate text-[10px] text-muted-foreground">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
			</div>
		</div>
	);
}

function SummaryStrip({
	actors,
	entities,
	rows,
}: {
	actors: number;
	entities: number;
	rows: number;
}) {
	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Investigation trail</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{rows}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Immutable operator and system events across wallet, bet, draw, settlement, and settings workflows.
						</div>
					</div>
					<div className="grid min-w-[230px] grid-cols-2 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Actors</div>
							<div className="ops-value mt-1">{actors}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Entities</div>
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
						<div className="text-sm font-semibold">Forensic audit log</div>
						<div className="mt-1 text-xs text-muted-foreground">
							Use actor and entity filters to trace a balance move, draw change, or admin action.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function ActorLink({ userId }: { userId: string | null }) {
	if (!userId) {
		return <span className="text-muted-foreground">system</span>;
	}

	return (
		<Link
			className="font-medium text-primary hover:underline"
			params={{ userId }}
			to="/users/$userId"
		>
			{userId}
		</Link>
	);
}

function EntityDrilldown({ log }: { log: AuditLog }) {
	const userId = metadataString(log.metadata, "userId");
	const drawId = metadataString(log.metadata, "drawId");
	const status = walletRequestStatusFromAction(log.action);

	switch (log.entityType) {
		case "user":
		case "profile":
		case "wallet":
			return (
				<Button asChild size="sm" variant="outline">
					<Link params={{ userId: log.entityId }} to="/users/$userId">
						<ExternalLink className="size-4" />
						<span>User</span>
					</Link>
				</Button>
			);
		case "bet":
			return (
				<Button asChild size="sm" variant="outline">
					<Link search={{ drawId, userId }} to="/bets">
						<ExternalLink className="size-4" />
						<span>Bets</span>
					</Link>
				</Button>
			);
		case "draw":
			return (
				<Button asChild size="sm" variant="outline">
					<Link to="/draws">
						<ExternalLink className="size-4" />
						<span>Draws</span>
					</Link>
				</Button>
			);
		case "wallet_request":
			return (
				<Button asChild size="sm" variant="outline">
					<Link search={{ requestStatus: status, userId }} to="/wallets">
						<ExternalLink className="size-4" />
						<span>Wallet</span>
					</Link>
				</Button>
			);
		case "bet_limit":
			return (
				<Button asChild size="sm" variant="outline">
					<Link to="/bet-limits">
						<ExternalLink className="size-4" />
						<span>Limits</span>
					</Link>
				</Button>
			);
		case "settings":
			return (
				<Button asChild size="sm" variant="outline">
					<Link to="/wallets">
						<ExternalLink className="size-4" />
						<span>Settings</span>
					</Link>
				</Button>
			);
		default:
			return null;
	}
}

function MetadataPreview({ metadata }: { metadata: unknown }) {
	const record = metadataRecord(metadata);
	const entries = Object.entries(record).slice(0, 4);
	const full = formatMetadata(metadata);

	if (entries.length === 0) {
		return <span className="text-xs text-muted-foreground">-</span>;
	}

	return (
		<div className="space-y-2">
			<div className="flex flex-wrap gap-1.5">
				{entries.map(([key, value]) => (
					<span
						className="inline-flex max-w-48 items-center gap-1 rounded-sm border border-white/10 bg-white/5 px-2 py-1 text-xs text-muted-foreground"
						key={key}
					>
						<span className="text-sky-200/80">{key}</span>
						<span className="truncate">{String(value)}</span>
					</span>
				))}
			</div>
			<details className="group">
				<summary className="cursor-pointer text-xs font-medium text-primary hover:underline">
					Raw metadata
				</summary>
				<div className="mt-2 max-w-96 break-all rounded-sm border border-white/10 bg-black/20 p-2 font-mono text-[10px] text-muted-foreground">
					{full}
				</div>
			</details>
		</div>
	);
}

function AuditFiltersForm({
	filters,
	onChange,
}: {
	filters: AuditFilters;
	onChange: (filters: AuditFilters) => void;
}) {
	const [actorUserId, setActorUserId] = useState(filters.actorUserId ?? "");
	const [entityId, setEntityId] = useState(filters.entityId ?? "");

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			actorUserId: actorUserId || undefined,
			entityId: entityId || undefined,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
				<input
					className="ops-input"
					onChange={(event) => setActorUserId(event.target.value)}
					placeholder="Filter by actor user id"
					value={actorUserId}
				/>
				<input
					className="ops-input"
					onChange={(event) => setEntityId(event.target.value)}
					placeholder="Filter by entity id"
					value={entityId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}

function AuditTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: AuditLog[];
}) {
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading audit logs</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				No audit logs found.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Audit logs</h2>
				<div className="text-xs text-muted-foreground">
					{rows.length} visible
				</div>
			</div>
			<div className="overflow-x-auto">
				<table className="table-sticky min-w-[980px] w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-3 py-2 font-medium">Action</th>
							<th className="px-3 py-2 font-medium">Actor</th>
							<th className="px-3 py-2 font-medium">Entity</th>
							<th className="px-3 py-2 font-medium">Created</th>
							<th className="px-3 py-2 font-medium">Client</th>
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
										<div className="flex size-7 items-center justify-center rounded-sm border border-white/10 bg-white/7 text-sky-200">
											<ShieldCheck className="size-4" />
										</div>
										<span className="font-semibold">{log.action}</span>
									</div>
									<div className="mt-2 max-w-56 truncate text-xs text-muted-foreground">
										{log.id}
									</div>
									<details className="group mt-3">
										<summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm border border-white/10 bg-white/6 px-2 py-1 text-xs font-semibold text-sky-200 transition hover:bg-white/10">
											<Braces className="size-3.5" />
											<span>Metadata</span>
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

export function AuditPage() {
	const queryClient = useQueryClient();
	const [filters, setFilters] = useState<AuditFilters>({});
	const [page, setPage] = useState(0);
	const pagedFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(page),
		}),
		[filters, page],
	);
	const audit = useQuery({
		queryFn: () => operationsApi.listAudit(pagedFilters),
		queryKey: queryKeys.audit(pagedFilters),
	});
	const rows = useMemo(() => getPageRows(audit.data), [audit.data]);
	const hasNext = hasNextPage(audit.data);
	const summary = useMemo(() => {
		const actors = new Set(rows.map((row) => row.actorUserId).filter(Boolean));
		const entities = new Set(rows.map((row) => row.entityType));

		return {
			actors: actors.size,
			entities: entities.size,
			rows: rows.length,
		};
	}, [rows]);
	const exportAudit = () => {
		downloadCsv(
			"audit.csv",
			[
				"id",
				"action",
				"actorUserId",
				"entityType",
				"entityId",
				"createdAt",
				"ipAddress",
				"userAgent",
				"metadata",
			],
			rows.map((log) => [
				log.id,
				log.action,
				log.actorUserId,
				log.entityType,
				log.entityId,
				log.createdAt,
				log.ipAddress,
				log.userAgent,
				formatMetadata(log.metadata),
			]),
		);
	};

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex items-start gap-3">
						<div className="flex size-10 items-center justify-center rounded-sm border border-white/10 bg-white/7 text-sky-200">
							<ShieldCheck className="size-5" />
						</div>
						<div>
							<div className="ops-eyebrow">Integrity</div>
							<h2 className="ops-title mt-1 font-semibold">Audit trail</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								Trace admin actions, entities, client details, and metadata.
							</p>
						</div>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button
							onClick={() =>
								void queryClient.invalidateQueries({
									queryKey: queryKeys.audit(),
								})
							}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
						<Button
							disabled={rows.length === 0}
							onClick={exportAudit}
							type="button"
							variant="outline"
						>
							<Download className="size-4" />
							<span>Export CSV</span>
						</Button>
					</div>
				</div>
				<SummaryStrip
					actors={summary.actors}
					entities={summary.entities}
					rows={summary.rows}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-3">
					<AuditMetricCard
						detail="Current page"
						icon={ShieldCheck}
						label="Events"
						value={String(summary.rows)}
					/>
					<AuditMetricCard
						detail="Human actors"
						icon={UserRound}
						label="Actors"
						tone={summary.actors > 0 ? "success" : "neutral"}
						value={String(summary.actors)}
					/>
					<AuditMetricCard
						detail="Distinct targets"
						icon={Braces}
						label="Entity types"
						tone="warning"
						value={String(summary.entities)}
					/>
				</div>
			</section>

			<AuditFiltersForm
				filters={filters}
				onChange={(nextFilters) => {
					setPage(0);
					setFilters(nextFilters);
				}}
			/>

			{audit.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(audit.error)}
				</div>
			) : null}

			<AuditTable isLoading={audit.isPending} rows={rows} />
			<PaginationControls
				hasNext={hasNext}
				isLoading={audit.isFetching}
				onPageChange={setPage}
				page={page}
			/>
		</div>
	);
}
