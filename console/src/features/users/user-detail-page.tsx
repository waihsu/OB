import { ArrowLeft, Loader2, ReceiptText, Ticket, WalletCards } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BetRows } from "./components/bet-rows";
import { DetailMetricCard } from "./components/detail-metric-card";
import { DetailPanel } from "./components/detail-panel";
import { DetailTabButton } from "./components/detail-tab-button";
import { LedgerRows } from "./components/ledger-rows";
import { ProfileSummary } from "./components/profile-summary";
import { WalletRequestRows } from "./components/wallet-request-rows";
import { useUserDetailPage } from "./hooks/use-user-detail-page";
import { detailTabs } from "./types";
import {
	formatAmount,
	formatDateTime,
	getErrorMessage,
} from "./utils/user-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function UserDetailPage({ userId }: { userId: string }) {
	const { t } = useAdminI18n();
	const {
		activeTab,
		bets,
		betsQuery,
		ledger,
		ledgerDelta,
		ledgerQuery,
		pendingRequests,
		requests,
		requestsQuery,
		setActiveTab,
		totalStake,
		user,
		userQuery,
	} = useUserDetailPage(userId);

	if (userQuery.isPending) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>{t("Loading user")}</span>
			</div>
		);
	}

	if (userQuery.isError || !user) {
		return (
			<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
				{userQuery.isError ? getErrorMessage(userQuery.error) : t("User not found")}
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
								{t("User operations")}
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
								<span>{t("All bets")}</span>
							</Link>
						</Button>
						<Button asChild variant="outline">
							<Link search={{ requestStatus: "pending", userId }} to="/wallets">
								<WalletCards className="size-4" />
								<span>{t("Wallet ops")}</span>
							</Link>
						</Button>
					</div>
				</div>
				<div className="flex gap-1 overflow-x-auto px-3 py-2">
					{detailTabs.map((tab) => (
						<DetailTabButton
							active={activeTab === tab}
							key={tab}
							onClick={() => setActiveTab(tab)}
						>
							{t(tab)}
						</DetailTabButton>
					))}
				</div>
			</section>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<DetailMetricCard
					icon={WalletCards}
					label={t("Wallet")}
					value={formatAmount(user.walletBalance)}
				/>
				<DetailMetricCard
					icon={Ticket}
					label={t("Recent stake")}
					value={formatAmount(totalStake)}
				/>
				<DetailMetricCard
					icon={ReceiptText}
					label={t("Ledger delta")}
					value={formatAmount(ledgerDelta)}
				/>
				<DetailMetricCard
					icon={WalletCards}
					label={t("Pending requests")}
					value={String(pendingRequests.length)}
				/>
			</div>

			{[betsQuery, ledgerQuery, requestsQuery].some((query) => query.isError) ? (
				<div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
					{t("Some user activity could not be loaded.")}
				</div>
			) : null}

			{activeTab === "Overview" ? (
				<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
					<ProfileSummary user={user} />
					<DetailPanel title={t("Activity summary")}>
						<div className="grid gap-2 text-sm">
							<div className="flex items-center justify-between rounded-sm border bg-muted/30 px-3 py-2">
								<span className="text-muted-foreground">{t("Recent bets")}</span>
								<span className="font-medium">{bets.length}</span>
							</div>
							<div className="flex items-center justify-between rounded-sm border bg-muted/30 px-3 py-2">
								<span className="text-muted-foreground">{t("Ledger entries")}</span>
								<span className="font-medium">{ledger.length}</span>
							</div>
							<div className="flex items-center justify-between rounded-sm border bg-muted/30 px-3 py-2">
								<span className="text-muted-foreground">{t("Wallet requests")}</span>
								<span className="font-medium">{requests.length}</span>
							</div>
						</div>
					</DetailPanel>
				</div>
			) : null}

			{activeTab === "Wallet" ? (
				<DetailPanel
					action={
						<Button asChild size="sm" variant="outline">
							<Link search={{ requestStatus: "pending", userId }} to="/wallets">
							{t("View all")}
							</Link>
						</Button>
					}
					title={t("Wallet requests")}
				>
					<WalletRequestRows rows={requests} />
				</DetailPanel>
			) : null}

			{activeTab === "Betting" ? (
				<DetailPanel
					action={
						<Button asChild size="sm" variant="outline">
							<Link search={{ userId }} to="/bets">
							{t("View all")}
							</Link>
						</Button>
					}
					title={t("Recent bets")}
				>
					<BetRows rows={bets} />
				</DetailPanel>
			) : null}

			{activeTab === "Ledger" ? (
				<DetailPanel title={t("Recent ledger")}>
					<LedgerRows rows={ledger} />
				</DetailPanel>
			) : null}

			{activeTab === "Audit" ? (
				<DetailPanel title={t("Audit context")}>
					<div className="space-y-3 text-sm">
						<div className="rounded-sm border bg-muted/30 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("User ID")}</div>
							<div className="mt-1 font-mono">{user.userId}</div>
						</div>
						<div className="rounded-sm border bg-muted/30 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Created")}</div>
							<div className="mt-1 font-medium">
								{formatDateTime(user.createdAt)}
							</div>
						</div>
						<div className="rounded-sm border bg-muted/30 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Last updated")}</div>
							<div className="mt-1 font-medium">
								{formatDateTime(user.updatedAt)}
							</div>
						</div>
					</div>
				</DetailPanel>
			) : null}
		</div>
	);
}
