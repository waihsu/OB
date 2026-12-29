import { Loader2 } from "lucide-react";
import type { Bet, Draw } from "@/entities/operations/types";
import { BetActions } from "./bet-actions";
import { StatusBadge } from "./bet-status-badges";
import { MetricCard } from "./bets-summary";
import { DrawContext } from "./draw-context";
import { formatAmount, formatDateTime } from "../utils/bet-formatters";

export function BetMobileCard({
	bet,
	canOperate,
	draw,
}: {
	bet: Bet;
	canOperate: boolean;
	draw?: Draw;
}) {
	return (
		<div className="ops-panel p-4">
			<div className="flex items-start justify-between gap-3">
				<div>
					<div className="font-semibold">#{bet.number}</div>
					<div className="mt-1 text-xs text-muted-foreground">
						{formatDateTime(bet.createdAt)}
					</div>
				</div>
				<StatusBadge status={bet.status} />
			</div>
			<div className="mt-4">
				<DrawContext bet={bet} draw={draw} />
			</div>
			<div className="mt-4 grid grid-cols-3 gap-2">
				<MetricCard label="Amount" value={formatAmount(bet.amount)} />
				<MetricCard label="Odds" value={String(bet.odds)} />
				<MetricCard label="Payout" value={formatAmount(bet.payout)} />
			</div>
			<div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="min-w-0 truncate text-xs text-muted-foreground">
					User {bet.userId}
				</div>
				<BetActions bet={bet} canOperate={canOperate} />
			</div>
		</div>
	);
}

export function BetsTable({
	bets,
	canOperate,
	drawsById,
	isLoading,
}: {
	bets: Bet[];
	canOperate: boolean;
	drawsById: Map<string, Draw>;
	isLoading: boolean;
}) {
	if (isLoading) {
		return (
			<div className="ops-card flex items-center gap-2 p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading bets</span>
			</div>
		);
	}

	if (bets.length === 0) {
		return (
			<div className="ops-card p-8 text-center text-sm text-muted-foreground">
				No bets found.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">Bets</h2>
				<div className="text-xs text-muted-foreground">
					{formatAmount(bets.length)} visible
				</div>
			</div>
			<div className="grid gap-3 p-3 lg:hidden">
				{bets.map((bet) => (
					<BetMobileCard
						bet={bet}
						canOperate={canOperate}
						draw={drawsById.get(bet.drawId)}
						key={bet.id}
					/>
				))}
			</div>
			<div className="hidden overflow-x-auto lg:block">
				<table className="table-sticky min-w-[1220px] w-full text-left text-sm">
					<thead className="bg-card text-xs uppercase text-muted-foreground">
						<tr>
							<th className="sticky-col px-4 py-3 font-medium">Number</th>
							<th className="px-4 py-3 font-medium">Draw</th>
							<th className="px-4 py-3 font-medium">Amount</th>
							<th className="px-4 py-3 font-medium">Odds</th>
							<th className="px-4 py-3 font-medium">Payout</th>
							<th className="px-4 py-3 font-medium">Status</th>
							<th className="px-4 py-3 font-medium">User</th>
							<th className="px-4 py-3 font-medium">Created</th>
							<th className="px-4 py-3 font-medium">Actions</th>
						</tr>
					</thead>
					<tbody>
						{bets.map((bet) => (
							<tr className="border-t border-white/8 align-top transition-colors hover:bg-white/[0.03]" key={bet.id}>
								<td className="sticky-col whitespace-nowrap bg-card/95 px-4 py-4">
									<div className="font-semibold">#{bet.number}</div>
									<div className="mt-1 max-w-28 truncate text-xs text-muted-foreground">
										{bet.id}
									</div>
								</td>
								<td className="px-4 py-4">
									<DrawContext bet={bet} draw={drawsById.get(bet.drawId)} />
								</td>
								<td className="px-4 py-4 font-medium">{formatAmount(bet.amount)}</td>
								<td className="px-4 py-4">{bet.odds}</td>
								<td className="px-4 py-4">{formatAmount(bet.payout)}</td>
								<td className="px-4 py-4">
									<StatusBadge status={bet.status} />
								</td>
								<td className="px-4 py-4">
									<div className="max-w-48 truncate text-muted-foreground">
										{bet.userId}
									</div>
								</td>
								<td className="px-4 py-4 text-muted-foreground">
									{formatDateTime(bet.createdAt)}
								</td>
								<td className="px-4 py-4">
									<BetActions bet={bet} canOperate={canOperate} />
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}
