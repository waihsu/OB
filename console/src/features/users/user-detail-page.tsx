import {
	ArrowDownRight,
	ArrowLeft,
	ArrowUpRight,
	Loader2,
	ReceiptText,
	Ticket,
	WalletCards,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { useState, type ComponentType, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type {
	AdminUser,
	Bet,
	LedgerEntry,
	WalletRequest,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

const formatAmount = (value: number | null) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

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

function StatusBadge({ status }: { status: string }) {
	const tone =
		status === "approved" || status === "won" || status === "active"
			? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
			: status === "pending"
				? "bg-amber-50 text-amber-700 ring-amber-600/20"
				: status === "rejected" ||
						status === "cancelled" ||
						status === "lost" ||
						status === "suspended"
					? "bg-rose-50 text-rose-700 ring-rose-600/20"
					: "bg-slate-50 text-slate-700 ring-slate-600/20";

	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}
		>
			{status}
		</span>
	);
}

function MetricCard({
	icon: Icon,
	label,
	value,
}: {
	icon: ComponentType<{ className?: string }>;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-sm border bg-card px-3 py-2 shadow-sm">
			<div className="flex items-center justify-between gap-3">
				<div className="truncate text-xs text-muted-foreground">{label}</div>
				<Icon className="size-4 shrink-0 text-muted-foreground" />
			</div>
			<div className="mt-1 font-mono text-xl font-semibold">{value}</div>
		</div>
	);
}

function ProfileSummary({ user }: { user: AdminUser }) {
	return (
		<section className="rounded-md border bg-card p-4 shadow-sm">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div>
					<h2 className="text-lg font-semibold">{user.name}</h2>
					<div className="mt-1 text-sm text-muted-foreground">{user.email}</div>
					<div className="mt-1 text-xs text-muted-foreground">{user.userId}</div>
					<div className="mt-3 flex flex-wrap gap-2">
						<StatusBadge status={user.role ?? "no role"} />
						<StatusBadge status={user.status ?? "no status"} />
						<StatusBadge
							status={user.emailVerified ? "email verified" : "email unverified"}
						/>
					</div>
				</div>
				<div className="grid gap-2 text-sm sm:grid-cols-2 lg:min-w-96">
					<div className="rounded-sm border bg-muted/30 px-3 py-2">
						<div className="text-xs uppercase text-muted-foreground">Wallet</div>
						<div className="mt-1 font-semibold">
							{formatAmount(user.walletBalance)}
						</div>
					</div>
					<div className="rounded-sm border bg-muted/30 px-3 py-2">
						<div className="text-xs uppercase text-muted-foreground">Created</div>
						<div className="mt-1 font-semibold">
							{formatDateTime(user.createdAt)}
						</div>
					</div>
					<div className="rounded-sm border bg-muted/30 px-3 py-2 sm:col-span-2">
						<div className="text-xs uppercase text-muted-foreground">Updated</div>
						<div className="mt-1 font-semibold">
							{formatDateTime(user.updatedAt)}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}

function BetRows({ rows }: { rows: Bet[] }) {
	if (rows.length === 0) {
		return <div className="text-sm text-muted-foreground">No bets found.</div>;
	}

	return (
		<div className="space-y-2">
			{rows.map((bet) => (
				<div className="flex items-center justify-between gap-4 border-b pb-2 last:border-b-0 last:pb-0" key={bet.id}>
					<div>
						<div className="font-medium">#{bet.number}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{bet.drawId} / {formatDateTime(bet.createdAt)}
						</div>
					</div>
					<div className="text-right">
						<div className="font-medium">{formatAmount(bet.amount)}</div>
						<div className="mt-1">
							<StatusBadge status={bet.status} />
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

function LedgerRows({ rows }: { rows: LedgerEntry[] }) {
	if (rows.length === 0) {
		return (
			<div className="text-sm text-muted-foreground">No ledger entries found.</div>
		);
	}

	return (
		<div className="space-y-2">
			{rows.map((entry) => {
				const positive = entry.amount >= 0;
				const Icon = positive ? ArrowUpRight : ArrowDownRight;

				return (
					<div className="flex items-center justify-between gap-4 border-b pb-2 last:border-b-0 last:pb-0" key={entry.id}>
						<div className="flex items-center gap-3">
							<div className="flex size-7 items-center justify-center rounded-sm bg-muted">
								<Icon className="size-4" />
							</div>
							<div>
								<div className="font-medium">{entry.type}</div>
								<div className="mt-1 text-xs text-muted-foreground">
									{formatDateTime(entry.createdAt)}
								</div>
							</div>
						</div>
						<div className="text-right">
							<div className="font-medium">{formatAmount(entry.amount)}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								Balance {formatAmount(entry.balanceAfter)}
							</div>
						</div>
					</div>
				);
			})}
		</div>
	);
}

function WalletRequestRows({ rows }: { rows: WalletRequest[] }) {
	if (rows.length === 0) {
		return (
			<div className="text-sm text-muted-foreground">
				No wallet requests found.
			</div>
		);
	}

	return (
		<div className="space-y-2">
			{rows.map((request) => (
				<div className="border-b pb-2 last:border-b-0 last:pb-0" key={request.id}>
					<div className="flex items-center justify-between gap-4">
						<div>
							<div className="font-medium">
								{request.type} / {request.paymentMethod}
							</div>
							<div className="mt-1 text-xs text-muted-foreground">
								Ref {request.paymentReference ?? "-"} /{" "}
								{formatDateTime(request.createdAt)}
							</div>
							{request.paymentProofUrl ? (
								<a
									className="mt-1 block text-xs font-medium text-primary hover:underline"
									href={request.paymentProofUrl}
									rel="noreferrer"
									target="_blank"
								>
									View proof
								</a>
							) : null}
						</div>
						<div className="text-right">
							<div className="font-medium">{formatAmount(request.amount)}</div>
							<div className="mt-1">
								<StatusBadge status={request.status} />
							</div>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

function Panel({
	action,
	children,
	title,
}: {
	action?: ReactNode;
	children: ReactNode;
	title: string;
}) {
	return (
		<section className="rounded-md border bg-card shadow-sm">
			<div className="flex items-center justify-between gap-3 border-b px-3 py-2">
				<h2 className="text-sm font-semibold">{title}</h2>
				{action}
			</div>
			<div className="p-3">{children}</div>
		</section>
	);
}

const detailTabs = ["Overview", "Wallet", "Betting", "Ledger", "Audit"] as const;
type DetailTab = (typeof detailTabs)[number];

function TabButton({
	active,
	children,
	onClick,
}: {
	active: boolean;
	children: ReactNode;
	onClick: () => void;
}) {
	return (
		<button
			className={`h-8 rounded-sm px-3 text-sm font-medium transition-colors ${
				active
					? "bg-primary text-primary-foreground"
					: "text-muted-foreground hover:bg-muted hover:text-foreground"
			}`}
			onClick={onClick}
			type="button"
		>
			{children}
		</button>
	);
}

export function UserDetailPage({ userId }: { userId: string }) {
	const [userQuery, betsQuery, ledgerQuery, requestsQuery] = useQueries({
		queries: [
			{
				queryFn: () => operationsApi.getUser(userId),
				queryKey: queryKeys.user(userId),
			},
			{
				queryFn: () => operationsApi.listBets({ limit: 8, userId }),
				queryKey: queryKeys.bets({ limit: 8, userId }),
			},
			{
				queryFn: () => operationsApi.listLedger({ limit: 8, userId }),
				queryKey: queryKeys.ledger({ limit: 8, userId }),
			},
			{
				queryFn: () => operationsApi.listWalletRequests({ limit: 8, userId }),
				queryKey: queryKeys.walletRequests({ limit: 8, userId }),
			},
		],
	});
	const [activeTab, setActiveTab] = useState<DetailTab>("Overview");

	const user = userQuery.data;
	const bets = betsQuery.data ?? [];
	const ledger = ledgerQuery.data ?? [];
	const requests = requestsQuery.data ?? [];
	const totalStake = bets.reduce((total, bet) => total + bet.amount, 0);
	const ledgerDelta = ledger.reduce((total, entry) => total + entry.amount, 0);
	const pendingRequests = requests.filter(
		(request) => request.status === "pending",
	);

	if (userQuery.isPending) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading user</span>
			</div>
		);
	}

	if (userQuery.isError || !user) {
		return (
			<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
				{userQuery.isError ? getErrorMessage(userQuery.error) : "User not found"}
			</div>
		);
	}

	return (
		<div className="space-y-4">
			<section className="rounded-md border bg-card shadow-sm">
				<div className="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex items-start gap-3">
						<Button asChild size="icon" variant="outline">
							<Link to="/users">
								<ArrowLeft className="size-4" />
							</Link>
						</Button>
						<div>
							<div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
								User operations
							</div>
							<h2 className="mt-1 text-base font-semibold">{user.name}</h2>
							<div className="mt-0.5 text-sm text-muted-foreground">
								{user.email}
							</div>
						</div>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button asChild variant="outline">
							<Link search={{ userId }} to="/bets">
								<Ticket className="size-4" />
								<span>All bets</span>
							</Link>
						</Button>
						<Button asChild variant="outline">
							<Link search={{ requestStatus: "pending", userId }} to="/wallets">
								<WalletCards className="size-4" />
								<span>Wallet ops</span>
							</Link>
						</Button>
					</div>
				</div>
				<div className="flex gap-1 overflow-x-auto px-3 py-2">
					{detailTabs.map((tab) => (
						<TabButton
							active={activeTab === tab}
							key={tab}
							onClick={() => setActiveTab(tab)}
						>
							{tab}
						</TabButton>
					))}
				</div>
			</section>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<MetricCard
					icon={WalletCards}
					label="Wallet"
					value={formatAmount(user.walletBalance)}
				/>
				<MetricCard
					icon={Ticket}
					label="Recent stake"
					value={formatAmount(totalStake)}
				/>
				<MetricCard
					icon={ReceiptText}
					label="Ledger delta"
					value={formatAmount(ledgerDelta)}
				/>
				<MetricCard
					icon={WalletCards}
					label="Pending requests"
					value={String(pendingRequests.length)}
				/>
			</div>

			{[betsQuery, ledgerQuery, requestsQuery].some((query) => query.isError) ? (
				<div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
					Some user activity could not be loaded.
				</div>
			) : null}

			{activeTab === "Overview" ? (
				<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
					<ProfileSummary user={user} />
					<Panel title="Activity summary">
						<div className="grid gap-2 text-sm">
							<div className="flex items-center justify-between rounded-sm border bg-muted/30 px-3 py-2">
								<span className="text-muted-foreground">Recent bets</span>
								<span className="font-medium">{bets.length}</span>
							</div>
							<div className="flex items-center justify-between rounded-sm border bg-muted/30 px-3 py-2">
								<span className="text-muted-foreground">Ledger entries</span>
								<span className="font-medium">{ledger.length}</span>
							</div>
							<div className="flex items-center justify-between rounded-sm border bg-muted/30 px-3 py-2">
								<span className="text-muted-foreground">Wallet requests</span>
								<span className="font-medium">{requests.length}</span>
							</div>
						</div>
					</Panel>
				</div>
			) : null}

			{activeTab === "Wallet" ? (
				<Panel
					action={
						<Button asChild size="sm" variant="outline">
							<Link search={{ requestStatus: "pending", userId }} to="/wallets">
								View all
							</Link>
						</Button>
					}
					title="Wallet requests"
				>
					<WalletRequestRows rows={requests} />
				</Panel>
			) : null}

			{activeTab === "Betting" ? (
				<Panel
					action={
						<Button asChild size="sm" variant="outline">
							<Link search={{ userId }} to="/bets">
								View all
							</Link>
						</Button>
					}
					title="Recent bets"
				>
					<BetRows rows={bets} />
				</Panel>
			) : null}

			{activeTab === "Ledger" ? (
				<Panel title="Recent ledger">
					<LedgerRows rows={ledger} />
				</Panel>
			) : null}

			{activeTab === "Audit" ? (
				<Panel title="Audit context">
					<div className="space-y-3 text-sm">
						<div className="rounded-sm border bg-muted/30 px-3 py-2">
							<div className="text-xs text-muted-foreground">User ID</div>
							<div className="mt-1 font-mono">{user.userId}</div>
						</div>
						<div className="rounded-sm border bg-muted/30 px-3 py-2">
							<div className="text-xs text-muted-foreground">Created</div>
							<div className="mt-1 font-medium">
								{formatDateTime(user.createdAt)}
							</div>
						</div>
						<div className="rounded-sm border bg-muted/30 px-3 py-2">
							<div className="text-xs text-muted-foreground">Last updated</div>
							<div className="mt-1 font-medium">
								{formatDateTime(user.updatedAt)}
							</div>
						</div>
					</div>
				</Panel>
			) : null}
		</div>
	);
}
