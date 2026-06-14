import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Bet, Draw, WalletRequest } from "@/entities/operations/types";
import { Panel } from "./panel";
import { displayDrawStatus } from "../utils/draw-state";

export function AlertItem({
	action,
	count,
	description,
	severity = "normal",
	title,
}: {
	action: ReactNode;
	count: number;
	description: string;
	severity?: "normal" | "warning";
	title: string;
}) {
	return (
		<div
			className={`min-w-0 rounded-sm border px-3 py-3 ${
				severity === "warning"
					? "border-amber-300/30 bg-amber-300/12"
					: "border-white/10 bg-white/5"
			}`}
		>
			<div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex min-w-0 items-start gap-3">
					<div
						className={`flex size-8 shrink-0 items-center justify-center rounded-sm border text-sm font-semibold ${
							severity === "warning"
								? "border-amber-300/30 bg-amber-300/16 text-amber-100"
								: "border-white/10 bg-white/7 text-muted-foreground"
						}`}
					>
						{count}
					</div>
					<div className="min-w-0">
						<div className="truncate text-sm font-medium">{title}</div>
						<div className="mt-0.5 text-xs text-muted-foreground">
							{description}
						</div>
					</div>
				</div>
				<div className="[&>a]:w-full [&>button]:w-full sm:[&>a]:w-auto sm:[&>button]:w-auto">
					{action}
				</div>
			</div>
		</div>
	);
}

export function OperationalAlerts({
	bets,
	draws,
	walletRequests,
}: {
	bets: Bet[];
	draws: Draw[];
	walletRequests: WalletRequest[];
}) {
	const pendingWithdrawals = walletRequests.filter(
		(request) => request.status === "pending" && request.type === "withdrawal",
	);
	const pendingDeposits = walletRequests.filter(
		(request) => request.status === "pending" && request.type === "deposit",
	);
	const closedDraws = draws.filter((draw) => displayDrawStatus(draw) === "closed");
	const resultedDraws = draws.filter((draw) => draw.status === "resulted");
	const highValuePendingBets = bets.filter(
		(bet) => bet.status === "pending" && bet.amount >= 100_000,
	);
	const alerts = [
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link
						search={{ requestStatus: "pending", requestType: "withdrawal" }}
						to="/wallets"
					>
						Review
					</Link>
				</Button>
			),
			count: pendingWithdrawals.length,
			description: "Withdrawal requests are waiting for reconciliation.",
			title: "Pending withdrawals",
			warning: pendingWithdrawals.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link
						search={{ requestStatus: "pending", requestType: "deposit" }}
						to="/wallets"
					>
						Review
					</Link>
				</Button>
			),
			count: pendingDeposits.length,
			description: "Deposit requests are waiting for payment matching.",
			title: "Pending deposits",
			warning: pendingDeposits.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link search={{ status: "closed" }} to="/draws">
						Open draws
					</Link>
				</Button>
			),
			count: closedDraws.length,
			description: "Closed draws need result entry.",
			title: "Draws waiting result",
			warning: closedDraws.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link search={{ status: "resulted" }} to="/draws">
						Settle
					</Link>
				</Button>
			),
			count: resultedDraws.length,
			description: "Resulted draws are waiting for settlement.",
			title: "Draws waiting settlement",
			warning: resultedDraws.length > 0,
		},
		{
			action: (
				<Button asChild size="sm" variant="outline">
					<Link search={{ status: "pending" }} to="/bets">
						Inspect
					</Link>
				</Button>
			),
			count: highValuePendingBets.length,
			description: "Pending bets at or above 100,000 are listed for operator review.",
			title: "High-value pending bets",
			warning: highValuePendingBets.length > 0,
		},
	];

	return (
		<Panel
			subtitle="Prioritized queues for operator review."
			title="Operational alerts"
		>
			<div className="space-y-2">
				{alerts.map((alert) => (
					<AlertItem
						action={alert.action}
						count={alert.count}
						description={alert.description}
						key={alert.title}
						severity={alert.warning ? "warning" : "normal"}
						title={alert.title}
					/>
				))}
			</div>
		</Panel>
	);
}
